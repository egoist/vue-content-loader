import { defineComponent, computed } from 'vue'
import uid from './uid'

// SVG user units only accept unitless numbers and pixel lengths, so values
// like `100%`, `auto` or `50vw` can't be expressed in a `viewBox`.
const pixelLength = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?(?:px)?$/i

export default defineComponent({
  name: 'ContentLoader',

  props: {
    width: {
      type: [Number, String],
    },
    height: {
      type: [Number, String],
    },
    viewBox: {
      type: String,
    },
    preserveAspectRatio: {
      type: String,
      default: 'xMidYMid meet',
    },
    speed: {
      type: Number,
      default: 2,
    },
    baseUrl: {
      type: String,
      default: '',
    },
    primaryColor: {
      type: String,
      default: '#f9f9f9',
    },
    secondaryColor: {
      type: String,
      default: '#ecebeb',
    },
    primaryOpacity: {
      type: Number,
      default: 1,
    },
    secondaryOpacity: {
      type: Number,
      default: 1,
    },
    uniqueKey: {
      type: String,
    },
    animate: {
      type: Boolean,
      default: true,
    },
  },

  setup(props) {
    const idClip = computed(() =>
      props.uniqueKey ? `${props.uniqueKey}-idClip` : uid()
    )
    const idGradient = computed(() =>
      props.uniqueKey ? `${props.uniqueKey}-idGradient` : uid()
    )
    const computedViewBox = computed(() => {
      if (props.viewBox != null) {
        return props.viewBox
      }
      // Only unitless numbers and pixel lengths can be expressed as SVG
      // user units, anything else (e.g. `100%`, `auto`) falls back to the
      // default drawing size for that axis.
      const [drawingWidth, drawingHeight] = [props.width, props.height].map(
        (value, index) => {
          const fallback = index === 0 ? 400 : 130
          if (value == null) {
            return fallback
          }
          const match = pixelLength.exec(String(value).trim())
          const parsed = match ? Number(match[0].replace(/px$/i, '')) : NaN
          return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
        }
      )
      return `0 0 ${drawingWidth} ${drawingHeight}`
    })

    return {
      idClip,
      idGradient,
      computedViewBox,
    }
  },

  render() {
    // Omit automatic dimensions. Browsers can reject "auto" as an SVG length.
    const [width, height] = [this.width, this.height].map(value =>
      typeof value === 'string' && value.trim().toLowerCase() === 'auto'
        ? undefined
        : value
    )
    return (
      <svg
        width={width}
        height={height}
        viewBox={this.computedViewBox}
        version="1.1"
        preserveAspectRatio={this.preserveAspectRatio}
      >
        <rect
          style={{ fill: `url(${this.baseUrl}#${this.idGradient})` }}
          clip-path={`url(${this.baseUrl}#${this.idClip})`}
          x="0"
          y="0"
          width="100%"
          height="100%"
        />

        <defs>
          <clipPath id={this.idClip}>
            {this.$slots.default ? (
              this.$slots.default()
            ) : (
              <rect x="0" y="0" rx="5" ry="5" width="100%" height="100%" />
            )}
          </clipPath>

          <linearGradient id={this.idGradient}>
            <stop
              offset="0%"
              stop-color={this.primaryColor}
              stop-opacity={this.primaryOpacity}
            >
              {this.animate ? (
                <animate
                  attributeName="offset"
                  values="-2; 1"
                  dur={`${this.speed}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </stop>
            <stop
              offset="50%"
              stop-color={this.secondaryColor}
              stop-opacity={this.secondaryOpacity}
            >
              {this.animate ? (
                <animate
                  attributeName="offset"
                  values="-1.5; 1.5"
                  dur={`${this.speed}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </stop>
            <stop
              offset="100%"
              stop-color={this.primaryColor}
              stop-opacity={this.primaryOpacity}
            >
              {this.animate ? (
                <animate
                  attributeName="offset"
                  values="-1; 2"
                  dur={`${this.speed}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </stop>
          </linearGradient>
        </defs>
      </svg>
    )
  },
})
