/* SILENCE BEFORE THE DROP: the trailer of Creature Catch. 105.76 s, 120 beats a minute exactly.
   bar n begins at B(n)=1.8+2n, a beat is .5 s. The story is the game's own: Lunarion, guardian of the moon, is worn out; the moon goes dark; an explorer with a cube brings the light back.
   act1 0-19.8 before · act2 19.8-35.8 the first drop · act3 35.8-51.3 the world and its people · act4 51.3-59.8 they grow · act5 59.8-75.8 the silence · act6 75.8-91.8 the second drop, legends · act7 91.8-99.8 everybody · act8 99.8-105.76 the title */
export const B=(n,b=0)=>1.8+2*n+.5*b,END=105.76;
const PARTS=['act1','act2','act3','act4','act5','act6','act7','act8'];
export default async(S,part)=>{
 await S.fonts([['Cinzel','/fonts/cinzel/files/cinzel-latin-700-normal.woff2',700],['Lilita','/fonts/lilita-one/files/lilita-one-latin-400-normal.woff2',400],['Baloo','/fonts/baloo-2/files/baloo-2-latin-800-normal.woff2',800]]);
 /* the grade everybody starts from; a shot changes only what it needs */
 S.BASE={con:.38,sat:1.12,vib:.22,vig:.32,bloom:.5,ap:.5,haze:.0};
 for(const p of PARTS)if(!part||part===p)await(await import(`./silence/${p}.js`)).default(S);
};
