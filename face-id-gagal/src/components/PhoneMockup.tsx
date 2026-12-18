import type {CSSProperties, ReactNode} from 'react';
export function PhoneMockup({children,style}:{children:ReactNode;style?:CSSProperties}){
 return <div style={{position:'absolute',left:210,top:215,width:660,height:1260,borderRadius:85,padding:16,background:'linear-gradient(135deg,#858e96 0%,#2e353d 8%,#0a0e13 45%,#79818a 100%)',boxShadow:'0 45px 120px #000e, 0 0 0 3px #090c11, inset 0 0 0 4px #ffffff22',...style}}>
  <div style={{position:'relative',overflow:'hidden',width:'100%',height:'100%',borderRadius:70,background:'#080d14',border:'2px solid #07090d'}}>
   <div style={{position:'absolute',left:0,right:0,top:0,height:68,zIndex:20,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 38px',fontFamily:'Inter, sans-serif',fontSize:21,fontWeight:700,color:'#f6f9fd'}}><span>23:14</span><span style={{letterSpacing:3,fontSize:17}}>▰ ▰ ▰ ▣</span></div>
   <div style={{position:'absolute',top:18,left:'50%',transform:'translateX(-50%)',width:182,height:44,borderRadius:24,background:'#000',zIndex:21,boxShadow:'0 1px 2px #4445'}}/>
   {children}
   <div style={{position:'absolute',bottom:18,left:'50%',transform:'translateX(-50%)',width:180,height:6,borderRadius:6,background:'#ffffff99',zIndex:15}}/>
  </div>
 </div>;
}
