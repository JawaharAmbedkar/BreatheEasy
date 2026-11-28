import app from './runtime.bundle.mjs'

export default function handler(req: any, res: any) {
  return app(req, res)
}
