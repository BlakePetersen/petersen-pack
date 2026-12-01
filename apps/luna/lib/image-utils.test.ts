// ABOUTME: Tests for image utilities
// ABOUTME: Validates CSS calculation logic for cropped images

import { describe, it, expect } from 'vitest'
import { getImageStyles, cropDataFromArea, ASPECT_RATIOS } from './image-utils'

describe('getImageStyles', () => {
  describe('uncropped images', () => {
    it('should return basic focal point styles when no crop data provided', () => {
      const result = getImageStyles(
        {
          url: 'https://example.com/image.jpg',
          focalX: 0.6,
          focalY: 0.4,
        },
        '16/9'
      )

      expect(result.container).toEqual({
        position: 'relative',
        width: '100%',
        aspectRatio: '16/9',
        overflow: 'hidden',
      })
      expect(result.image).toEqual({
        objectFit: 'cover',
        objectPosition: '60% 40%',
      })
    })

    it('should default focal point to center when not provided', () => {
      const result = getImageStyles(
        {
          url: 'https://example.com/image.jpg',
        },
        '4/3'
      )

      expect(result.image.objectPosition).toBe('50% 50%')
    })

    it('should handle null focal values', () => {
      const result = getImageStyles({
        url: 'https://example.com/image.jpg',
        focalX: null,
        focalY: null,
      })

      expect(result.image.objectPosition).toBe('50% 50%')
    })

    it('should omit aspectRatio when not provided', () => {
      const result = getImageStyles({
        url: 'https://example.com/image.jpg',
      })

      expect(result.container.aspectRatio).toBeUndefined()
    })
  })

  describe('cropped images', () => {
    // A 1200x800 photo with its middle 600x400 cropped
    const photo = {
      url: 'https://example.com/image.jpg',
      width: 1200,
      height: 800,
      cropX: 0.25,
      cropY: 0.25,
      cropWidth: 0.5,
      cropHeight: 0.5,
    }

    // The part of the image the container shows, as fractions of the image
    function visibleRegion({ image }: ReturnType<typeof getImageStyles>) {
      const percent = (value: unknown) => parseFloat(String(value))
      const [width, height] = [percent(image.width), percent(image.height)]
      return [
        -percent(image.left) / width,
        -percent(image.top) / height,
        100 / width,
        100 / height,
      ].map((n) => Math.round(n * 1000) / 1000 + 0)
    }

    it('should show exactly the crop when no frame is given', () => {
      expect(visibleRegion(getImageStyles(photo))).toEqual([
        0.25, 0.25, 0.5, 0.5,
      ])
    })

    it('should show exactly the crop for an asymmetric crop', () => {
      const result = getImageStyles({
        ...photo,
        focalX: 0.5,
        focalY: 0.5,
        cropX: 0.1,
        cropY: 0.2,
        cropWidth: 0.6,
        cropHeight: 0.4,
      })

      expect(visibleRegion(result)).toEqual([0.1, 0.2, 0.6, 0.4])
    })

    it('should shape the container like the cropped pixels', () => {
      const [width, height] = String(
        getImageStyles(photo).container.aspectRatio
      ).split('/')

      expect(Number(width) / Number(height)).toBeCloseTo(1.5)
    })

    it('should ignore the focal point when the frame has the crop shape', () => {
      const result = getImageStyles(
        { ...photo, focalX: 0.3, focalY: 0.7 },
        '3 / 2'
      )

      expect(visibleRegion(result)).toEqual([0.25, 0.25, 0.5, 0.5])
    })

    it.each([
      // frame, focalX, focalY, visible [x, y, width, height]
      ['1 / 1', 0.5, 0.5, [0.333, 0.25, 0.333, 0.5]],
      ['1/1', 0.5, 0.5, [0.333, 0.25, 0.333, 0.5]],
      ['1.5 / 1.5', 0.5, 0.5, [0.333, 0.25, 0.333, 0.5]],
      ['1', 0.5, 0.5, [0.333, 0.25, 0.333, 0.5]],
      ['1 / 1', 0.3, 0.7, [0.267, 0.25, 0.333, 0.5]],
      ['1 / 1', 0.7, 0.3, [0.4, 0.25, 0.333, 0.5]],
      ['3 / 1', 0.5, 0.5, [0.25, 0.375, 0.5, 0.25]],
      ['3 / 1', 0.7, 0.3, [0.25, 0.275, 0.5, 0.25]],
      ['3 / 1', 0.3, 0.7, [0.25, 0.475, 0.5, 0.25]],
    ])(
      'should fill a %s frame around focal point %s, %s',
      (frame, focalX, focalY, visible) => {
        const result = getImageStyles({ ...photo, focalX, focalY }, frame)

        expect(visibleRegion(result)).toEqual(visible)
      }
    )

    it.each([
      ['1 / 1', 0, 0, [0.25, 0.25, 0.333, 0.5]],
      ['1 / 1', 1, 1, [0.417, 0.25, 0.333, 0.5]],
      ['3 / 1', 0, 0, [0.25, 0.25, 0.5, 0.25]],
      ['3 / 1', 1, 1, [0.25, 0.5, 0.5, 0.25]],
    ])(
      'should stay inside the crop in a %s frame with focal point %s, %s',
      (frame, focalX, focalY, visible) => {
        const result = getImageStyles({ ...photo, focalX, focalY }, frame)

        expect(visibleRegion(result)).toEqual(visible)
      }
    )

    it.each([
      ['1 / 1', [0.083, 0, 0.333, 0.5]],
      ['3 / 1', [0, 0.125, 0.5, 0.25]],
    ])(
      'should center on the crop in a %s frame without a focal point',
      (frame, visible) => {
        const result = getImageStyles(
          { ...photo, cropX: 0, cropY: 0, focalX: null, focalY: null },
          frame
        )

        expect(visibleRegion(result)).toEqual(visible)
      }
    )

    // Crop coordinates describe the flipped image; the focal point does not.
    it.each([
      ['1 / 1', { flipHorizontal: true }, [0.4, 0.25, 0.333, 0.5]],
      ['1 / 1', { flipVertical: true }, [0.267, 0.25, 0.333, 0.5]],
      ['3 / 1', { flipVertical: true }, [0.25, 0.475, 0.5, 0.25]],
      ['3 / 1', { flipHorizontal: true }, [0.25, 0.275, 0.5, 0.25]],
    ])(
      'should mirror the focal point in a %s frame with %o',
      (frame, flip, visible) => {
        const result = getImageStyles(
          { ...photo, ...flip, focalX: 0.3, focalY: 0.3 },
          frame
        )

        expect(visibleRegion(result)).toEqual(visible)
      }
    )

    it('should show the whole crop when image dimensions are unknown', () => {
      const result = getImageStyles(
        { ...photo, width: null, height: null, focalX: 0.3 },
        '3 / 1'
      )

      expect(visibleRegion(result)).toEqual([0.25, 0.25, 0.5, 0.5])
    })

    it.each(['custom', '0 / 1', '1 / 0', '-1 / 1', ''])(
      'should show the whole crop in its own shape for frame "%s"',
      (frame) => {
        const result = getImageStyles({ ...photo, focalX: 0.3 }, frame)

        expect(visibleRegion(result)).toEqual([0.25, 0.25, 0.5, 0.5])
        expect(result.container).toEqual(getImageStyles(photo).container)
      }
    )

    it('should require all crop fields to be present', () => {
      const result = getImageStyles({
        url: 'https://example.com/image.jpg',
        cropX: 0.25,
        cropY: 0.25,
        cropWidth: 0.5,
        // Missing cropHeight
      })

      expect(result.image.transform).toBeUndefined()
    })
  })
})

describe('cropDataFromArea', () => {
  it('should convert cropper percentages to fractions', () => {
    const data = cropDataFromArea({ x: 10, y: 20, width: 60, height: 40 })

    expect(data.cropX).toBeCloseTo(0.1)
    expect(data.cropY).toBeCloseTo(0.2)
    expect(data.cropWidth).toBeCloseTo(0.6)
    expect(data.cropHeight).toBeCloseTo(0.4)
  })

  it('should place the focal point at the center of the crop', () => {
    const data = cropDataFromArea({ x: 10, y: 50, width: 60, height: 40 })

    expect(data.focalX).toBeCloseTo(0.4)
    expect(data.focalY).toBeCloseTo(0.7)
  })
})

describe('ASPECT_RATIOS', () => {
  it('should have correct aspect ratio values', () => {
    expect(ASPECT_RATIOS['1:1'].value).toBe(1)
    expect(ASPECT_RATIOS['4:3'].value).toBe(4 / 3)
    expect(ASPECT_RATIOS['16:9'].value).toBe(16 / 9)
    expect(ASPECT_RATIOS['3:2'].value).toBe(3 / 2)
    expect(ASPECT_RATIOS['9:16'].value).toBe(9 / 16)
    expect(ASPECT_RATIOS['3:4'].value).toBe(3 / 4)
    expect(ASPECT_RATIOS['2:3'].value).toBe(2 / 3)
    expect(ASPECT_RATIOS.original.value).toBeNull()
    expect(ASPECT_RATIOS.custom.value).toBeNull()
  })

  it('should have descriptive labels', () => {
    expect(ASPECT_RATIOS['1:1'].label).toBe('Square (1:1)')
    expect(ASPECT_RATIOS['4:3'].label).toBe('Landscape (4:3)')
    expect(ASPECT_RATIOS['16:9'].label).toBe('Landscape (16:9)')
    expect(ASPECT_RATIOS['3:2'].label).toBe('Landscape (3:2)')
    expect(ASPECT_RATIOS['9:16'].label).toBe('Portrait (9:16)')
    expect(ASPECT_RATIOS['3:4'].label).toBe('Portrait (3:4)')
    expect(ASPECT_RATIOS['2:3'].label).toBe('Portrait (2:3)')
    expect(ASPECT_RATIOS.original.label).toBe('Original')
    expect(ASPECT_RATIOS.custom.label).toBe('Custom')
  })
})
