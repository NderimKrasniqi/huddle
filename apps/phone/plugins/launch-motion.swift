  override func customize(_ rootView: UIView) {
    super.customize(rootView)
    guard !UIAccessibility.isReduceMotionEnabled,
          let splash = (rootView as? RCTSurfaceHostingProxyRootView)?.loadingView,
          let art = splash.subviews.compactMap({ $0 as? UIImageView }).first,
          let image = art.image, let pixels = image.cgImage else { return }

    // The gutters in the 320-point launch image separate the flower, star and ghost.
    let columns: [CGFloat] = [0, 100, 221, 320]
    let start = CACurrentMediaTime()
    for (index, left) in columns.dropLast().enumerated() {
      let character = CALayer()
      let width = columns[index + 1] - left
      character.frame = CGRect(x: left, y: 136, width: width, height: 160)
      character.contents = pixels
      character.contentsScale = image.scale
      character.contentsRect = CGRect(x: left / 320, y: 136 / 320, width: width / 320, height: 0.5)
      art.layer.addSublayer(character)

      let hop = CAKeyframeAnimation(keyPath: "transform.translation.y")
      hop.values = [0, -9, 0, 0]
      hop.keyTimes = [0, 0.14, 0.34, 1]
      hop.timingFunctions = [.init(name: .easeOut), .init(name: .easeInEaseOut), .init(name: .linear)]
      hop.duration = 0.84
      hop.beginTime = start + Double(index) * 0.105
      hop.repeatCount = .infinity
      character.add(hop, forKey: "hop")
    }
  }
