// Style des montages. Police : Inter partout (2026-12-20, demande de l'utilisateur : « trop brouillon », même allure que le fil,
// qui emploie la police du système ; Inter, libre, en est la plus proche et rend pareil sur toute machine). Seul le terminal garde une chasse fixe.
// Le feutre et les coutures viennent de la mascotte en peluche : les annotations sont des étiquettes
// cousues, reliées par un fil à ce qu'elles montrent. Chaque compte a sa couleur vive ; jamais de fond sombre, sauf le voile du gabarit `photo_pleine` (titre écrit sur la photo, demande de l'utilisateur du 2026-12-20).
export const FORMAT = { largeur: 1080, hauteur: 1350 };

export const COMPTES_MONTAGE = ['nodi', 'repo', 'pyxo', 'mova', 'pulse', 'radar'] as const;
export type Compte = (typeof COMPTES_MONTAGE)[number];

const GRAIN = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='320'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .11 0 0 0 0 .1 0 0 0 0 .14 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='320' height='320' filter='url(%23g)'/%3E%3C/svg%3E`;

export const FEUILLE_DE_STYLE = `
* { box-sizing: border-box; margin: 0; }
html, body { background: #fff; }
.planche { --encre: #1d1b23; --papier: #fffdf8; --marge: 64px; position: relative; overflow: hidden; display: flex; flex-direction: column; padding: 50px var(--marge) 0; color: var(--encre); font-family: 'Inter', sans-serif;
  background: radial-gradient(1200px 860px at 8% -6%, rgba(255, 255, 255, .88), transparent 66%), var(--accent); }
.planche::after { content: ""; position: absolute; inset: 0; background: url("${GRAIN}"); opacity: .13; mix-blend-mode: multiply; pointer-events: none; z-index: 9; }
[data-compte="nodi"] { --accent: #7fe0bd; }
[data-compte="repo"] { --accent: #f7ab79; }
[data-compte="pyxo"] { --accent: #7cc4f5; }
[data-compte="mova"] { --accent: #c9a7f5; }
[data-compte="pulse"] { --accent: #f5c04e; }
[data-compte="radar"] { --accent: #6fe3dc; }
.tete { position: relative; z-index: 3; display: flex; align-items: center; gap: 16px; font: 700 34px/1 'Inter', sans-serif; }
.avatar { width: 74px; height: 74px; border-radius: 50%; box-shadow: 0 0 0 4px var(--papier); }
.badge { padding: 9px 16px 10px; border-radius: 999px; background: var(--encre); color: #faf2e0; font-size: 26px; }
.surtitre { margin-left: auto; font: 500 26px/1 'Inter', sans-serif; }
.titre { position: relative; z-index: 2; margin-top: 30px; max-width: 952px; font-family: 'Inter', sans-serif; font-weight: 800; letter-spacing: -.035em; line-height: 1.03; text-wrap: balance; }
.heros { position: relative; z-index: 3; flex: 1; min-height: 0; margin-top: 34px; }
.heros img { display: block; }
.fenetre { position: absolute; inset: 0 -130px -40px 0; padding: 14px 14px 0; border-radius: 26px 0 0 0; background: var(--papier); box-shadow: 0 34px 60px -24px rgba(29, 27, 35, .42); transform: rotate(-1.1deg); transform-origin: 0 0; overflow: hidden; }
.fenetre img { width: 100%; height: 100%; object-fit: cover; object-position: left top; border-radius: 14px 0 0 0; }
.photo { margin: 30px calc(var(--marge) * -1) 0; }
.photo img { width: 100%; height: 100%; object-fit: cover; }
.photo::before { content: ""; position: absolute; left: 34px; right: 34px; top: -16px; border-top: 5px dashed var(--encre); }
.detourage { margin-top: -86px; }
.disque { position: absolute; right: -90px; bottom: -180px; width: 880px; height: 880px; border-radius: 50%; background: rgba(255, 255, 255, .62); }
.decoupe { position: absolute; right: -30px; bottom: 56px; width: 96%; max-height: 112%; object-fit: contain; object-position: right bottom; filter: drop-shadow(0 30px 34px rgba(29, 27, 35, .34)); }
.carte { position: absolute; padding: 12px; border-radius: 22px; background: var(--papier); box-shadow: 0 30px 54px -24px rgba(29, 27, 35, .42); }
.carte img { width: 100%; height: 100%; object-fit: cover; border-radius: 12px; }
.carte.avant { left: 0; top: 0; width: 62%; height: 62%; transform: rotate(-2.2deg); filter: saturate(.72); }
.carte.apres { right: -70px; bottom: 140px; width: 74%; height: 60%; transform: rotate(1.4deg); }
.carte figcaption, .etiquette { position: absolute; padding: 19px 26px 21px; border-radius: 18px; background: var(--papier); font: 700 40px/1.12 'Inter', sans-serif; outline: 3px dashed var(--encre); outline-offset: -9px; box-shadow: 0 8px 18px -8px rgba(29, 27, 35, .5); }
.carte figcaption { left: -8px; top: -14px; }
.apres figcaption { left: auto; top: auto; right: 96px; bottom: -18px; background: var(--encre); color: #faf2e0; outline-color: #faf2e0; }
.heros > .etiquette { max-width: 560px; }
.etiquette { z-index: 5; transform: rotate(-.6deg); overflow-wrap: anywhere; }
.pile { position: absolute; z-index: 5; left: 0; right: 40px; bottom: 96px; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; }
.pile .etiquette { position: static; max-width: 100%; }
.point { position: absolute; z-index: 4; width: 28px; height: 28px; margin: -14px 0 0 -14px; border-radius: 50%; background: var(--accent); border: 6px solid var(--encre); }
.fils { position: absolute; inset: 0; z-index: 4; width: 100%; height: 100%; overflow: visible; }
.fils line { stroke: var(--encre); stroke-width: 4.5; stroke-linecap: round; stroke-dasharray: 11 12; vector-effect: non-scaling-stroke; }
.lentille { position: absolute; z-index: 4; overflow: hidden; right: 6px; bottom: 96px; width: 450px; height: 450px; border-radius: 50%; background: var(--papier); border: 12px solid var(--papier); box-shadow: 0 0 0 4px var(--encre), 0 30px 50px -18px rgba(29, 27, 35, .55); }
.lentille img { position: absolute; left: 50%; top: 50%; max-width: none; }
.papier { position: absolute; inset: 0 -40px 92px 0; padding: 50px 46px; border-radius: 26px 0 0 26px; background: var(--papier); box-shadow: 0 34px 60px -24px rgba(29, 27, 35, .42); transform: rotate(-.9deg); font: 500 46px/1.5 'Recursive', monospace; font-variation-settings: 'MONO' 1, 'CASL' 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.fiches { display: flex; flex-direction: column; justify-content: center; gap: 30px; padding: 0 0 100px; list-style: none; }
.fiche { overflow-wrap: anywhere; padding: 38px 44px 40px; border-radius: 26px; background: var(--papier); font: 700 50px/1.14 'Inter', sans-serif; outline: 4px dashed var(--encre); outline-offset: -11px; box-shadow: 0 16px 30px -16px rgba(29, 27, 35, .5); }
.fiche:nth-child(odd) { transform: rotate(-.8deg); margin-right: 60px; }
.fiche:nth-child(even) { transform: rotate(.7deg); margin-left: 60px; }
.etapes { display: flex; flex-direction: column; justify-content: safe center; align-items: stretch; padding: 0 0 100px; list-style: none; }
.etape { display: flex; align-items: center; gap: 30px; overflow-wrap: anywhere; padding: 28px 40px 30px 30px; border-radius: 26px; background: var(--papier); font: 700 44px/1.14 'Inter', sans-serif; outline: 4px dashed var(--encre); outline-offset: -11px; box-shadow: 0 16px 30px -16px rgba(29, 27, 35, .5); }
.etape:nth-child(4n+1) { transform: rotate(-.7deg); margin-right: 50px; }
.etape:nth-child(4n+3) { transform: rotate(.6deg); margin-left: 50px; }
.etape .texte { flex: 1; min-width: 0; }
.numero { flex: none; display: grid; place-items: center; width: 76px; height: 76px; border-radius: 50%; background: var(--accent); border: 5px solid var(--encre); font: 800 40px/1 'Inter', sans-serif; }
.fleche { display: flex; justify-content: center; height: 58px; }
.fleche svg { height: 100%; overflow: visible; }
.fleche path { fill: none; stroke: var(--encre); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.fleche path:first-child { stroke-dasharray: 9 10; }
.etapes[data-nombre="4"] .etape { gap: 22px; padding: 18px 32px 20px 22px; font-size: 37px; }
.etapes[data-nombre="4"] .etape:nth-child(4n+1) { margin-right: 28px; }
.etapes[data-nombre="4"] .etape:nth-child(4n+3) { margin-left: 28px; }
.etapes[data-nombre="4"] .numero { width: 60px; height: 60px; border-width: 4px; font-size: 32px; }
.etapes[data-nombre="4"] .fleche { height: 40px; }
.ligne { display: block; }
.ligne b { padding: 0 10px; border-radius: 8px; background: var(--accent); font-weight: 800; }
.grille { display: grid; grid-template-columns: repeat(2, 1fr); grid-auto-rows: 1fr; gap: 26px 28px; padding: 0 0 112px; list-style: none; }
.grille[data-nombre="5"] .apercu:last-child { grid-column: 1 / -1; justify-self: center; width: calc(50% - 14px); }
.apercu { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
.apercu:nth-child(odd) { transform: rotate(-.6deg); }
.apercu:nth-child(even) { transform: rotate(.5deg); }
.apercu .cadre { flex: 1; min-height: 0; padding: 10px; border-radius: 20px; background: var(--papier); box-shadow: 0 22px 40px -22px rgba(29, 27, 35, .5); outline: 3px dashed var(--encre); outline-offset: -6px; overflow: hidden; }
.apercu .cadre img { width: 100%; height: 100%; object-fit: cover; object-position: center top; border-radius: 12px; }
.apercu .cadre.vide { display: grid; place-items: center; background: rgba(255, 253, 248, .55); box-shadow: none; }
.indisponible { font: 700 34px/1.1 'Inter', sans-serif; opacity: .7; }
.nom-site { align-self: flex-start; max-width: 100%; padding: 8px 20px 10px; border-radius: 999px; background: var(--encre); color: #faf2e0; font: 700 32px/1.1 'Inter', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: clip; }
/* Dossier par étapes (2026-11-10) : une carte de feutre cousue par ressource ; la scène est dessinée par nous (accessoire
   de l'étape au trait d'encre et mascotte de l'agent), jamais une image de tiers. */
.cartes { display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 1fr; gap: 18px 20px; padding: 0 0 106px; list-style: none; }
.carte-outil { --scene: #f7ab79; display: flex; flex-direction: column; min-height: 0; padding: 9px; border-radius: 22px; background: var(--papier); outline: 3px dashed var(--encre); outline-offset: -5px; box-shadow: 0 18px 30px -18px rgba(29, 27, 35, .55); }
.carte-outil:nth-child(3n+1) { transform: rotate(-.7deg); }
.carte-outil:nth-child(3n) { transform: rotate(.6deg); }
.carte-outil[data-etape="storyboard"] { --scene: #f7ab79; }
.carte-outil[data-etape="production"] { --scene: #7cc4f5; }
.carte-outil[data-etape="animation"] { --scene: #7fe0bd; }
.carte-outil[data-etape="effets"] { --scene: #f5c04e; }
.carte-outil[data-etape="son"] { --scene: #6fe3dc; }
.carte-outil[data-etape="blender"] { --scene: #f7ab79; }
.carte-outil[data-etape="web3d"] { --scene: #7cc4f5; }
.carte-outil[data-etape="images"] { --scene: #f5c04e; }
.scene { position: relative; flex: 1; min-height: 0; border-radius: 15px; overflow: hidden; background: radial-gradient(120% 90% at 70% 0%, rgba(255, 255, 255, .7), transparent 60%), var(--scene); }
.scene svg { position: absolute; right: 2%; top: 7%; width: 70%; height: 86%; overflow: visible; }
.scene .acc * { fill: none; stroke: var(--encre); stroke-width: 5; stroke-linecap: round; stroke-linejoin: round; }
.scene .acc .plein { fill: var(--papier); }
.scene .acc .clair { fill: rgba(255, 255, 255, .75); }
.scene .acc .encre { fill: var(--encre); }
.scene .acc .trait { stroke-width: 8; }
.mascotte { position: absolute; left: 10px; bottom: -6px; height: 70%; filter: drop-shadow(0 6px 6px rgba(29, 27, 35, .3)); }
.infos { display: flex; flex-direction: column; gap: 3px; padding: 9px 6px 3px; }
.etape-outil { display: flex; align-items: center; gap: 8px; font: 600 17px/1 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; }
.etape-outil::before { content: ""; width: 12px; height: 12px; border-radius: 50%; background: var(--scene); box-shadow: 0 0 0 2.5px var(--encre); }
.nom-outil { font: 800 27px/1.02 'Inter', sans-serif; letter-spacing: -.015em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.auteur-outil { font: 500 17px/1.1 'Inter', sans-serif; color: rgba(29, 27, 35, .62); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* Titre sur la photo (2026-12-20) : la photo couvre la planche, un voile sombre porte le titre en blanc (contraste garanti). */
[data-gabarit="photo_pleine"] { background: #17131f; color: #fff; }
[data-gabarit="photo_pleine"]::after { opacity: 0; }
.plein { position: absolute; inset: 0; margin: 0; z-index: 0; }
.plein img { width: 100%; height: 100%; object-fit: cover; }
.plein::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15, 11, 24, .72) 0%, rgba(15, 11, 24, .08) 22%, rgba(15, 11, 24, .1) 42%, rgba(15, 11, 24, .9) 74%, #0f0b18 100%); }
[data-gabarit="photo_pleine"] .pied { color: var(--encre); }
[data-gabarit="photo_pleine"] .tete { text-shadow: 0 2px 10px rgba(0, 0, 0, .6); }
[data-gabarit="photo_pleine"] .badge { background: #fff; color: var(--encre); text-shadow: none; }
[data-gabarit="photo_pleine"] .titre { margin-top: auto; margin-bottom: 118px; padding-left: 26px; border-left: 12px solid var(--accent); text-shadow: 0 3px 18px rgba(0, 0, 0, .55); }
/* Classement (2026-12-20) : barres horizontales à la couleur de l'éditeur, valeur dans la barre ; dessin maison, chiffres attribués. */
.classement { display: flex; flex-direction: column; padding: 0 0 104px; }
.mesure { align-self: flex-start; max-width: 100%; padding: 10px 20px 12px; border-radius: 999px; background: var(--encre); color: #faf2e0; font: 600 26px/1.15 'Inter', sans-serif; }
.barres { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 12px; margin-top: 22px; padding: 26px 28px; border-radius: 28px; background: var(--papier); box-shadow: 0 30px 54px -26px rgba(29, 27, 35, .5); list-style: none; }
.barre { flex: 1; min-height: 0; max-height: 104px; display: flex; align-items: center; gap: 16px; }
.logo-editeur { flex: none; display: grid; place-items: center; width: 58px; height: 58px; border-radius: 16px; background: #fff; box-shadow: 0 0 0 2.5px rgba(29, 27, 35, .14); font: 800 30px/1 'Inter', sans-serif; color: var(--c); }
.logo-editeur img { width: 62%; height: 62%; object-fit: contain; }
.nom-barre { flex: none; width: 318px; font: 700 31px/1.08 'Inter', sans-serif; overflow-wrap: anywhere; }
.piste { flex: 1; min-width: 0; align-self: stretch; display: flex; align-items: center; }
.plein-barre { height: 78%; max-height: 74px; display: flex; align-items: center; justify-content: flex-end; padding: 0 18px; border-radius: 14px; background: var(--c); color: #fff; }
.plein-barre b { font: 800 38px/1 'Inter', sans-serif; }
.tete-de-liste .nom-barre { font-weight: 800; }
.tete-de-liste .plein-barre { box-shadow: 0 0 0 5px var(--papier), 0 0 0 9px var(--c); }
.classement[data-nombre="9"] .nom-barre, .classement[data-nombre="10"] .nom-barre { font-size: 27px; }
.classement[data-nombre="9"] .logo-editeur, .classement[data-nombre="10"] .logo-editeur { width: 48px; height: 48px; border-radius: 13px; }
/* Face-à-face (2026-12-20) : deux cartes, puis les valeurs citées ligne à ligne ; le côté mis en avant est entouré. */
.duel { display: flex; flex-direction: column; gap: 26px; padding: 0 0 108px; }
.camps { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 26px; }
.camp { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 34px 22px 30px; border-radius: 28px; background: var(--papier); border-bottom: 14px solid var(--c); box-shadow: 0 26px 46px -24px rgba(29, 27, 35, .5); }
.camp.gauche { transform: rotate(-1.2deg); }
.camp.droite { transform: rotate(1.1deg); }
.camp .logo-editeur { width: 132px; height: 132px; border-radius: 34px; font-size: 70px; }
.nom-duel { font: 800 46px/1.02 'Inter', sans-serif; letter-spacing: -.02em; text-align: center; overflow-wrap: anywhere; }
.vs { position: absolute; left: 50%; top: 50%; translate: -50% -50%; z-index: 2; display: grid; place-items: center; width: 104px; height: 104px; border-radius: 50%; background: var(--encre); color: #faf2e0; font: 800 38px/1 'Inter', sans-serif; box-shadow: 0 0 0 8px var(--accent); }
.lignes-duel { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: center; padding: 10px 26px; border-radius: 28px; background: var(--papier); box-shadow: 0 26px 46px -24px rgba(29, 27, 35, .5); list-style: none; }
.ligne-duel { flex: 1; min-height: 0; max-height: 170px; display: grid; grid-template-columns: 1fr 1.25fr 1fr; align-items: center; gap: 14px; }
.ligne-duel + .ligne-duel { border-top: 3px dashed rgba(29, 27, 35, .22); }
.valeur-duel { justify-self: center; padding: 10px 22px 12px; border-radius: 18px; font: 800 68px/1 'Inter', sans-serif; white-space: nowrap; }
.valeur-duel.gagne { background: var(--accent); box-shadow: 0 0 0 4px var(--encre); }
.libelle-duel { text-align: center; font: 600 32px/1.15 'Inter', sans-serif; color: rgba(29, 27, 35, .78); overflow-wrap: anywhere; }
.pied { position: absolute; z-index: 6; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; gap: 24px; padding: 16px var(--marge) 18px; background: var(--papier); font: 400 22px/1.2 'Inter', sans-serif; }
`;
