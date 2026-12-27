
export default {
  bootstrap: () => import('./main.server.mjs').then(m => m.default),
  inlineCriticalCss: false,
  baseHref: '/',
  locale: undefined,
  routes: [
  {
    "renderMode": 0,
    "route": "/"
  },
  {
    "renderMode": 0,
    "route": "/viec-lam"
  },
  {
    "renderMode": 0,
    "route": "/cv"
  },
  {
    "renderMode": 0,
    "route": "/dang-nhap"
  },
  {
    "renderMode": 0,
    "route": "/dang-ky"
  },
  {
    "renderMode": 0,
    "redirectTo": "/",
    "route": "/**"
  }
],
  entryPointToBrowserMapping: undefined,
  assets: {
    'index.csr.html': {size: 1633, hash: 'eea72205a6e73f8b1b07a2b121b8641a96c1c0d5d03844f3aecc7f491465158a', text: () => import('./assets-chunks/index_csr_html.mjs').then(m => m.default)},
    'index.server.html': {size: 2173, hash: '6e195040afbbf158df3bcf3d95d371ff63ddfea2f025c0b0169aa4a11f0c420d', text: () => import('./assets-chunks/index_server_html.mjs').then(m => m.default)}
  },
};
