/* The one chair every style tile shows. Only its colours and line change (via CSS). */
document.querySelectorAll('[data-chair]').forEach((el) => {
  el.innerHTML = `<svg viewBox="0 0 400 440" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path class="wood far" d="M176 262 L146 424 M292 256 L326 424"/>
    <path class="wood" d="M96 150 L128 268 L92 426 M344 164 L322 262 L356 426 M128 268 L322 262"/>
    <path class="cushion back" d="M62 40 Q56 14 84 12 L112 10 Q136 10 141 34 L184 216 Q188 238 166 242 L136 246 Q114 248 108 226 Z"/>
    <path class="cushion seat" d="M128 214 Q124 196 146 194 L322 184 Q346 184 348 208 L349 224 Q349 246 326 248 L156 258 Q136 258 133 240 Z"/>
    <path class="wood arm" d="M88 150 Q150 138 210 146 T352 156"/>
  </svg>`
})
