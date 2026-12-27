import { useEffect, useRef } from 'react'
import { FRAGMENT, VERTEX } from '../lib/shader'

const PIXEL_BUDGET = 700_000
const FRAME_MS = 1000 / 30

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

interface Props {
  /** Time of day: 0 is before dawn, 1 is morning. */
  light: number
  view: 'home' | 'app'
}

/** The lake. Without WebGL the still photograph behind the canvas stays visible. */
export function Scene({ light, view }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const target = useRef(light)
  const place = useRef(view)
  const wake = useRef<() => void>(() => {})

  useEffect(() => {
    target.current = light
    place.current = view
    wake.current()
  }, [light, view])

  useEffect(() => {
    const el = canvas.current!
    const gl = el.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
    const program = gl && createProgram(gl)
    if (!gl || !program) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const corner = gl.getAttribLocation(program, 'a')
    gl.enableVertexAttribArray(corner)
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const [r, t, p, h] = [at('r'), at('t'), at('p'), at('h')]

    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let now = target.current
    let quality = 1
    let slow = 0
    let last = 0
    let frame = 0
    let onScreen = true

    const resize = () => {
      const { clientWidth: w, clientHeight: height } = el
      const scale = Math.min(devicePixelRatio || 1, Math.sqrt(PIXEL_BUDGET / Math.max(1, w * height))) * quality
      el.width = Math.max(1, Math.round(w * scale))
      el.height = Math.max(1, Math.round(height * scale))
      gl.viewport(0, 0, el.width, el.height)
    }
    const draw = (time: number) => {
      gl.uniform2f(r, el.width, el.height)
      gl.uniform1f(t, still.matches ? 12 : 12 + time / 1000)
      gl.uniform1f(p, now)
      gl.uniform1f(h, el.width < el.height * 1.2 ? 0.4 : place.current === 'home' ? 0.25 : 0.34)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      el.dataset.ready = ''
    }
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop)
      const gap = time - last
      if (gap < FRAME_MS - 4) return
      last = time
      // Drop resolution on devices that can't keep up.
      if (gap < 500) slow = gap > 48 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 12 && quality > 0.5) {
        quality *= 0.75
        slow = 0
        resize()
      }
      now += (target.current - now) * Math.min(1, gap / 700)
      draw(time)
    }
    const run = () => {
      cancelAnimationFrame(frame)
      if (!onScreen || document.hidden) return
      if (still.matches) {
        now = target.current
        frame = requestAnimationFrame(draw)
      } else {
        last = performance.now()
        frame = requestAnimationFrame(loop)
      }
    }
    wake.current = () => still.matches && run()

    const sizes = new ResizeObserver(() => {
      resize()
      draw(performance.now())
    })
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry!.isIntersecting
      run()
    })
    sizes.observe(el)
    visibility.observe(el)
    document.addEventListener('visibilitychange', run)
    still.addEventListener('change', run)
    return () => {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      visibility.disconnect()
      document.removeEventListener('visibilitychange', run)
      still.removeEventListener('change', run)
      wake.current = () => {}
    }
  }, [])

  return (
    <div className={`scene ${view}`} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}
