import {writeFile,mkdir} from 'node:fs/promises';
const bg='#f6ead3',ink='#36454b',warm='#b7755b';
const states=[
'M64 81 C48 83 30 88 18 74 C8 62 13 48 24 48 C34 48 41 57 35 65 C31 70 23 68 23 62 C23 58 26 56 29 58',
'M64 81 C48 85 30 93 14 84 C4 78 4 66 14 60 C24 54 41 61 43 69 C44 76 33 80 28 75 C24 71 27 67 31 69',
'M64 81 C48 85 32 91 22 81 C12 71 16 53 30 50 C46 47 54 61 47 73 C41 82 29 79 30 70 C31 64 37 62 40 67'
];
const moustache=animated=>`<g fill="none" stroke="${ink}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="${states[0]}">${animated?`<animate attributeName="d" dur="6s" repeatCount="indefinite" values="${[...states,states[1],states[0]].join(';')}" calcMode="spline" keyTimes="0;.25;.5;.75;1" keySplines=".42 0 .58 1;.42 0 .58 1;.42 0 .58 1;.42 0 .58 1"/>`:''}</path></g>`;
const logo=animated=>`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="26" fill="${bg}"/><path d="M37 39Q38 17 64 15Q91 17 92 39L87 77Q84 106 64 113Q44 106 41 77Z" fill="#e2bf9e" stroke="${ink}" stroke-width="2.2"/><path d="M34 39Q34 16 55 15Q67 7 77 17Q96 17 96 39Q67 25 34 39Z" fill="${ink}"/><path d="M43 48Q50 43 57 48M71 48Q78 43 85 48" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linecap="round"/><ellipse cx="50" cy="56" rx="3" ry="3.6" fill="${ink}"/><ellipse cx="78" cy="56" rx="3" ry="3.6" fill="${ink}"/><path d="M63 51L57 71Q64 75 71 71" fill="none" stroke="${warm}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 95Q64 97 70 95" fill="none" stroke="${warm}" stroke-width="2.1" stroke-linecap="round"/>${moustache(animated)}<g transform="translate(128 0) scale(-1 1)">${moustache(animated)}</g></svg>`;
await mkdir('public/brand',{recursive:true});await writeFile('public/brand/mark.svg',logo(true));await writeFile('public/icon.svg',logo(false));
