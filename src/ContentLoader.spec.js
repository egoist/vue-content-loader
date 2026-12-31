import 'regenerator-runtime/runtime'
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import ContentLoader from './ContentLoader'

describe('ContentLoader', () => {
  it('has default values for props', () => {
    const wrapper = mount(ContentLoader)

    expect(wrapper.vm.width).toBe(undefined)
    expect(wrapper.vm.height).toBe(undefined)
    expect(wrapper.vm.speed).toBe(2)
    expect(wrapper.vm.preserveAspectRatio).toBe('xMidYMid meet')
    expect(wrapper.vm.baseUrl).toBe('')
    expect(wrapper.vm.primaryColor).toBe('#f9f9f9')
    expect(wrapper.vm.secondaryColor).toBe('#ecebeb')
    expect(wrapper.vm.primaryOpacity).toBe(1)
    expect(wrapper.vm.secondaryOpacity).toBe(1)
    expect(wrapper.vm.uniqueKey).toBe(undefined)
    expect(wrapper.vm.animate).toBe(true)
  })

  it.each([
    ['100%', 'auto', '0 0 400 130'],
    ['calc(100% - 2rem)', '64px', '0 0 400 64'],
    ['320.5px', '10vh', '0 0 320.5 130'],
    ['320', '50%', '0 0 320 130'],
    ['2.5e2px', '0', '0 0 2.5e2 0'],
  ])(
    'derives a numeric viewBox for %s × %s on server and client',
    async (width, height, viewBox) => {
      const props = { width, height, uniqueKey: 'responsive' }
      const wrapper = mount(ContentLoader, { props })
      expect(wrapper.attributes()).toMatchObject({ width, height, viewBox })

      const markup = await renderToString(h(ContentLoader, props))
      const page = new DOMParser().parseFromString(markup, 'text/html')
      expect(page.querySelector('svg').getAttribute('viewBox')).toBe(viewBox)
    }
  )

  it('recalculates numeric coordinates when switching to responsive sizes', async () => {
    const wrapper = mount(ContentLoader, { props: { width: 320, height: 90 } })
    await wrapper.setProps({ width: '100%' })
    expect(wrapper.attributes('viewBox')).toBe('0 0 400 90')

    await wrapper.setProps({ viewBox: '0 0 20 10', width: '50vw' })
    expect(wrapper.attributes()).toMatchObject({
      width: '50vw',
      viewBox: '0 0 20 10',
    })
    await wrapper.setProps({ viewBox: null, width: '180px' })
    expect(wrapper.attributes('viewBox')).toBe('0 0 180 90')
  })

  it('has viewbox, version and aspect ratio attributes on svg element', () => {
    const wrapper = mount(ContentLoader, {
      props: {
        width: 300,
        height: 200,
        preserveAspectRatio: 'xMaxYMid slice',
      },
    })

    expect(wrapper.find('svg').attributes()).toEqual({
      width: '300',
      height: '200',
      preserveAspectRatio: 'xMaxYMid slice',
      version: '1.1',
      viewBox: '0 0 300 200',
    })
  })

  it('draws a rect filled by the gradient and clipped by the shapes', () => {
    const wrapper = mount(ContentLoader)

    expect(wrapper.find('rect').attributes()).toEqual({
      style: `fill: url(#${wrapper.vm.idGradient});`,
      'clip-path': `url(#${wrapper.vm.idClip})`,
      x: '0',
      y: '0',
      width: '100%',
      height: '100%',
    })
  })

  it('draws a clipPath with a unique ID', () => {
    const wrapper = mount(ContentLoader)

    expect(wrapper.find('defs clipPath').attributes()).toEqual({
      id: wrapper.vm.idClip,
    })
  })

  it('draws a linear gradient with a unique ID', () => {
    const wrapper = mount(ContentLoader)

    expect(wrapper.find('defs linearGradient').attributes()).toEqual({
      id: wrapper.vm.idGradient,
    })
  })

  it('draws a linear gradient with 3 stops', () => {
    const wrapper = mount(ContentLoader)
    const stops = wrapper.findAll('defs linearGradient stop')

    expect(stops.length).toBe(3)
    expect(stops[0].attributes()).toEqual({
      offset: '0%',
      'stop-color': '#f9f9f9',
      'stop-opacity': '1',
    })
    expect(stops[1].attributes()).toEqual({
      offset: '50%',
      'stop-color': '#ecebeb',
      'stop-opacity': '1',
    })
    expect(stops[2].attributes()).toEqual({
      offset: '100%',
      'stop-color': '#f9f9f9',
      'stop-opacity': '1',
    })
  })

  it('animates the gradient by default using given speed', () => {
    const wrapper = mount(ContentLoader)
    const animations = wrapper.findAll('defs linearGradient animate')

    expect(animations.length).toBe(3)
    expect(animations[0].attributes()).toEqual({
      attributeName: 'offset',
      values: '-2; 1',
      dur: '2s',
      repeatCount: 'indefinite',
    })
    expect(animations[1].attributes()).toEqual({
      attributeName: 'offset',
      values: '-1.5; 1.5',
      dur: '2s',
      repeatCount: 'indefinite',
    })
    expect(animations[2].attributes()).toEqual({
      attributeName: 'offset',
      values: '-1; 2',
      dur: '2s',
      repeatCount: 'indefinite',
    })
  })

  it('does not animate if animate prop is false', () => {
    const wrapper = mount(ContentLoader, {
      props: {
        animate: false,
      },
    })

    expect(wrapper.findAll('defs linearGradient animate').length).toBe(0)
  })

  it('has a default element to clip with', () => {
    const wrapper = mount(ContentLoader)

    expect(wrapper.find('defs clipPath rect').attributes()).toEqual({
      x: '0',
      y: '0',
      rx: '5',
      ry: '5',
      width: '100%',
      height: '100%',
    })
  })

  it('outputs the default slot within the clipPath', () => {
    const wrapper = mount(ContentLoader, {
      slots: {
        default: '<circle cx="30" cy="30" r="30" />',
      },
    })

    expect(wrapper.find('defs clipPath circle').html()).toEqual(
      '<circle cx="30" cy="30" r="30"></circle>'
    )
  })

  it('use the baseUrl to link the gradient & clip path', () => {
    const wrapper = mount(ContentLoader, {
      props: {
        baseUrl: '/path',
      },
    })

    expect(wrapper.find('rect').attributes()).toMatchObject({
      style: `fill: url(/path#${wrapper.vm.idGradient});`,
      'clip-path': `url(/path#${wrapper.vm.idClip})`,
    })
  })

  it('use the uniqueKey to generate static IDs', () => {
    const wrapper = mount(ContentLoader, {
      props: {
        uniqueKey: 'unique',
      },
    })

    expect(wrapper.vm.idClip).toEqual('unique-idClip')
    expect(wrapper.vm.idGradient).toEqual('unique-idGradient')
  })

  it('apply extra attributes on the root element', () => {
    const wrapper = mount(ContentLoader, {
      props: {
        class: 'loader',
        id: 'loader',
      },
    })

    expect(wrapper.find('svg').classes()).toEqual(['loader'])
    expect(wrapper.find('svg').attributes()).toMatchObject({ id: 'loader' })
  })

  it('updates the computedViewBox when props change', async () => {
    const wrapper = mount(ContentLoader, {
      props: {
        viewBox: '0 0 100 100',
      },
    })

    expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 100 100')

    await wrapper.setProps({ viewBox: '0 0 200 200' })
    expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 200 200')

    await wrapper.setProps({ viewBox: null, width: 50, height: 100 })
    expect(wrapper.find('svg').attributes('viewBox')).toBe('0 0 50 100')
  })
})
