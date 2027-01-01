// The souvenir is assembled entirely on-device. Copy the freshly rendered
// WebGL frame synchronously, without preserving the drawing buffer on scroll.
export function postcard(product) {
  const button = document.querySelector('#postcard')
  const result = document.querySelector('#download-result')
  const landscape = new Image()
  landscape.src = './images/evening.webp'
  let timer
  button.onclick = async () => {
    button.disabled = true
    clearTimeout(timer)
    try {
      await Promise.all([landscape.decode(), document.fonts.ready])
      const canvas = document.createElement('canvas')
      canvas.width = 3024
      canvas.height = 1890
      const ctx = canvas.getContext('2d')
      ctx.scale(2, 2)
      ctx.drawImage(landscape, 0, 0, 1512, 945)
      const ink = '#fffdf1'
      ctx.fillStyle = ink
      ctx.strokeStyle = ink
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.save()
      ctx.translate(102, 103)
      ctx.rotate(-0.083)
      ctx.font = '48px Lobster'
      ctx.letterSpacing = '-1.6px'
      ctx.fillText('Молоко', 0, 0)
      ctx.fill(new Path2D('M4 13 Q66 -1 144 11 Q85 9 10 18 Q2 18 4 13'))
      ctx.restore()
      ctx.save()
      ctx.translate(65, 345)
      ctx.rotate(-0.086)
      ctx.font = '700 144px "Caveat Variable"'
      ctx.letterSpacing = '-3px'
      ctx.fillText('Привет', 110, 0)
      ctx.fillText('из детства!', 0, 130, 778)
      ctx.lineWidth = 7
      ctx.stroke(new Path2D('M160 177 Q390 141 647 165 Q436 152 382 185'))
      ctx.restore()
      product.renderer.render(product.scene, product.camera)
      ctx.drawImage(product.canvas, 0, 0, 1512, 945)
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Empty image')
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'Привет из детства.png'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 20000)
      result.textContent = 'Открытка готова'
    } catch {
      result.textContent = 'Не удалось сохранить. Попробуйте ещё раз.'
    } finally {
      timer = setTimeout(() => {
        result.textContent = ''
      }, 4000)
      button.disabled = false
    }
  }
}
