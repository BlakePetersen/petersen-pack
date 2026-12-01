// ABOUTME: Tests for EditableImage's server-rendered markup
// ABOUTME: Covers the frame and visible region of cropped images

import { describe, it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { EditableImage } from './EditableImage'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => {} }) }))

// A 1200x800 photo with its middle 600x400 cropped
const croppedPhoto = {
  width: 1200,
  height: 800,
  focalX: 0.3,
  focalY: 0.5,
  cropX: 0.25,
  cropY: 0.25,
  cropWidth: 0.5,
  cropHeight: 0.5,
}

function render(displayAspectRatio?: string) {
  const html = renderToStaticMarkup(
    <EditableImage
      imageId="image-1"
      imageType="gallery"
      imageData={croppedPhoto}
      displayAspectRatio={displayAspectRatio}
      src="/photo.jpg"
      alt="Photo"
      width={800}
      height={600}
    />
  )
  const style = (pattern: RegExp) =>
    Object.fromEntries(
      (html.match(pattern)?.[1] ?? '')
        .split(';')
        .map((declaration) => declaration.split(':'))
    )
  return {
    frame: style(/<div[^>]*style="([^"]*)"/),
    image: style(/<img[^>]*style="([^"]*)"/),
  }
}

describe('EditableImage with a crop', () => {
  it('should give the frame the shape of the crop so it has a height', () => {
    const [width, height] = String(render().frame['aspect-ratio']).split('/')

    expect(Number(width) / Number(height)).toBeCloseTo(1.5)
  })

  it('should fill a differently shaped frame without stretching', () => {
    const { image } = render('1 / 1')

    // A square of 400x400 pixels, so the 1200x800 image is 300% x 200%
    expect(parseFloat(image.width)).toBeCloseTo(300)
    expect(parseFloat(image.height)).toBeCloseTo(200)
    expect(parseFloat(image.left)).toBeCloseTo(-80)
  })
})
