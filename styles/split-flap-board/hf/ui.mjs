// Reusable look for the split-flap-board style: palette and stylesheet (tiles, flaps, rules, boarding pass).
// Fonts: Barlow Condensed (tiles, headlines) and JetBrains Mono (labels). Both SIL OFL, files in assets/fonts.

export const C = { board: "#0A0B0E", amber: "#FFB81C", cream: "#F2EEE3", ink: "#14120E", coral: "#E5533D", teal: "#2FA6A0", green: "#4BD58A", dim: "#7C7F8A", glass: "#FFD98A" };

export const css = `
@font-face{font-family:'BC';src:url('assets/fonts/BarlowCondensed-SemiBold.ttf');font-weight:600;font-display:block}
@font-face{font-family:'BC';src:url('assets/fonts/BarlowCondensed-Bold.ttf');font-weight:700;font-display:block}
@font-face{font-family:'JB';src:url('assets/fonts/JetBrainsMono-VF.ttf');font-weight:100 800;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:${C.board}}
#root{position:relative;width:100%;height:100%;overflow:hidden;background:radial-gradient(120% 70% at 50% 0%,#15171D 0%,${C.board} 62%);color:${C.cream};-webkit-font-smoothing:antialiased}
#cam{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:540px 760px;will-change:transform}
.grp{position:absolute;left:0;top:0;width:1080px;height:1920px;display:none}
.bez{position:absolute;left:22px;top:22px;right:22px;bottom:22px;border:2px solid #2A2D35;border-radius:30px;pointer-events:none}
.mono{position:absolute;font-family:'JB',monospace;line-height:1.15;letter-spacing:.08em;white-space:nowrap}
.pip{position:absolute;width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;font:700 26px/1 'BC';background:#1B1D23;color:#4A4D57}
.rule{position:absolute;left:110px;width:860px;height:5px;background:${C.amber};opacity:.85}
.row{position:absolute;display:flex}
.tile{position:relative;flex:none;border-radius:9px;box-shadow:0 4px 9px rgba(0,0,0,.65);background:#101114}
.hf{position:absolute;left:0;right:0;height:50%;overflow:hidden;backface-visibility:hidden}
.hf span{position:absolute;left:0;right:0;height:200%;display:flex;align-items:center;justify-content:center;font-family:'BC';font-weight:600;line-height:1;padding-bottom:.04em}
.th,.ft{top:0;border-radius:9px 9px 0 0;background:linear-gradient(#2B2D35,#22242B);transform-origin:50% 100%;box-shadow:inset 0 2px 0 rgba(255,255,255,.08)}
.bh,.fb{top:50%;border-radius:0 0 9px 9px;background:linear-gradient(#17181C,#111215);transform-origin:50% 0;box-shadow:inset 0 -3px 7px rgba(0,0,0,.65)}
.th span,.ft span{top:0}
.bh span,.fb span{top:-100%;opacity:.7}
.fb{z-index:3}.ft{z-index:3}
.hl{position:absolute;left:0;right:0;top:calc(50% - 2px);height:4px;background:#040405;z-index:5;box-shadow:0 1px 0 rgba(255,255,255,.07)}
.hl::before,.hl::after{content:"";position:absolute;top:-1px;width:6px;height:6px;border-radius:50%;background:#4A4D57}
.hl::before{left:4px}.hl::after{right:4px}
.bar{position:absolute;height:18px;border-radius:3px}
.pass{position:absolute;display:flex;background:${C.cream};border-radius:20px;color:${C.ink};box-shadow:0 14px 30px rgba(0,0,0,.6);overflow:hidden}
.pass-main{position:relative;flex:1;padding:30px 36px}
.pl{font:600 22px/1 'JB';letter-spacing:.16em;color:#6B665A}
.pv{font:700 84px/1 'BC';letter-spacing:.02em;color:${C.ink}}
.pv2{font:700 38px/1.1 'BC';letter-spacing:.02em;color:${C.ink};margin-top:6px}
.perf{width:0;border-left:5px dotted #9A9484;margin:16px 0}
.stub{width:200px;padding:30px 24px;background:#E8E0CC;position:relative}
.barcode{height:110px;margin-top:10px;background:repeating-linear-gradient(90deg,${C.ink} 0 4px,transparent 4px 7px,${C.ink} 7px 8px,transparent 8px 13px,${C.ink} 13px 18px,transparent 18px 20px)}
`;
