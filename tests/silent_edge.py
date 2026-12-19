"""所有測試在導覽前安裝靜音設定，包含新分頁和子框架。"""
SILENT = r"""(() => {
  if (window.__silentTest) return
  const state = window.__silentTest = {speech: [], outputs: []}
  if (window.speechSynthesis) {
    Object.defineProperty(speechSynthesis, 'speak', {
      value(utterance) { state.speech.push(utterance.text) }
    })
  }
  if (!window.AudioContext) return
  // 保留真實節點、時間及分析器，最後一段到喇叭的訊號才歸零。
  const gains = new WeakMap()
  const {connect, disconnect} = AudioNode.prototype
  function muted(target) {
    if (!(target instanceof AudioDestinationNode) || !(target.context instanceof AudioContext)) return target
    if (!gains.has(target)) {
      const gain = target.context.createGain()
      gain.gain.value = 0
      connect.call(gain, target)
      gains.set(target, gain)
      state.outputs.push(gain)
    }
    return gains.get(target)
  }
  AudioNode.prototype.connect = function(target, ...rest) {
    const result = connect.call(this, muted(target), ...rest)
    return result instanceof AudioNode ? target : result
  }
  AudioNode.prototype.disconnect = function(...args) {
    if (args.length) args[0] = muted(args[0])
    return disconnect.apply(this, args)
  }
})()"""

class SilentEdge:
    def __init__(self, playwright, *flags):
        self.browser = playwright.chromium.launch(
            channel='msedge', headless=True,
            args=['--mute-audio', '--disable-audio-output', *flags])

    def new_context(self, **options):
        context = self.browser.new_context(**options)
        context.add_init_script(script=SILENT)
        return context

    def new_page(self, **options):
        # 維持 Browser.new_page 的生命週期，關閉分頁也會關閉該 context。
        page = self.browser.new_page(**options)
        page.context.add_init_script(script=SILENT)
        page.evaluate(SILENT)
        return page

    def close(self):
        self.browser.close()
