const paths = {
 star:'<path fill="#ffdb38" stroke-width="2" d="m12 1 3.4 6.7 7.4 1.1-5.4 5.3 1.3 7.4-6.7-3.4-6.7 3.4 1.3-7.4-5.4-5.3 7.4-1.1Z"/>',
 left:'<path stroke-width="2.1" d="M6 18q-4-3-4-8V8q1-3 3 0l1 3V5a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v8l2-2q3-2 2 2l-5 6v3H6Z"/>',
 right:'<path stroke-width="2.1" transform="translate(24 0) scale(-1 1)" d="M6 18q-4-3-4-8V8q1-3 3 0l1 3V5a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v8l2-2q3-2 2 2l-5 6v3H6Z"/>',
 legs:'<path d="M3 4h8l2 7 7 3q2 1 2 4v2H3Zm0 13h18m-7-5-1 2m-3-4-1 2"/>',
 head:'<circle cx="12" cy="12" r="10"/><path d="M8 9v1m8-1v1m-8 5q4 4 8 0"/>',
 player:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z"/>',
 dice:'<g transform="rotate(14 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3.1" d="M8 8h.01M16 8h.01M12 12h.01M16 16h.01M8 16h.01"/></g>',
 play:'<path d="M5 4Q5 1 8 3L21 11Q22 12 21 13L8 21Q5 23 5 20Z" fill="currentColor"/>',
 plus:'<path stroke-width="3.7" d="M12 4v16M4 12h16"/>',
 join:'<path d="M13 4h6q2 0 2 2v12q0 2-2 2h-6M8 7l5 5-5 5M2 12h10"/>',
 gamepad:'<path d="M9 6h6q5-2 6 5l1 6q-1 5-7-1H9q-6 6-7 1l1-6q1-7 6-5ZM6 11h4m-2-2v4m7-1h.1m2-2h.1"/>',
 help:'<path stroke-width="3.7" d="M7 7a5 4.5 0 1 1 8 4q-3 1-3 3m0 5.5v.1"/>',
 sound:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="M16 8q4 4 0 8m3-12q7 8 0 16"/>',
 mute:'<path fill="currentColor" d="M2 9h4l6-5v16l-6-5H2Z"/><path d="m16 9 6 6m0-6-6 6"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/>',
 chat:'<path d="M8 19 3 22V6q0-3 3-3h12q3 0 3 3v10q0 3-3 3ZM8 11h.1m4 0h.1m4 0h.1"/>',
 menu:'<path stroke-width="3.5" d="M4 6h16M4 12h16M4 18h16"/>',
 timer:'<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 0v4m0 4v4l3 1m3-7 2-2"/>',
 team:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2q0-6 7-6t7 6v2M16 4q6 3 0 7m2 3q4 1 4 7"/>'
}
export const icon = key => '<i><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg></i>'
document.querySelectorAll('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
