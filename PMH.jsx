import { useState, useCallback, useEffect, useRef } from "react";

/* ═══════════════════════════════════════════════════
   DATA — initial seed (all managed via Admin panel)
   ═══════════════════════════════════════════════════ */
const gid = () => Math.random().toString(36).substring(2, 8).toUpperCase();
const fmtD = d => d ? new Date(d).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric"}) : "—";
const fmtDT = d => d ? new Date(d).toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}) : "—";
const today = () => new Date().toISOString().split("T")[0];
const now = () => new Date().toISOString();
const isEmailValid = v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const fmtDuration = (from,to) => {
  if(!from)return"";
  const ms=(to?new Date(to):new Date())-new Date(from);
  const min=Math.floor(ms/60000),h=Math.floor(min/60),d=Math.floor(h/24),w=Math.floor(d/7),m=Math.floor(d/30);
  if(m>=6)return"trop longtemps 😴";
  if(m>=1)return`${m} mois`;
  if(w>=1)return`${w} sem`;
  if(d>=1)return`${d} jour${d>1?"s":""}`;
  if(h>=1){const rm=min%60;return rm>0?`${h}h${String(rm).padStart(2,"0")}`:`${h}h`;}
  return`${Math.max(1,min)} min`;
};

const INIT_CLIENTS = [
  { id: gid(), nom: "FRANCE GARDIENNAGE", adresse: "15 Rue de la Sécurité, 75012 Paris", tel: "01 44 55 66 77", email: "contact@yopmail.com", serveur: "srv-fg01", observationDossier: "Client VIP — Toujours contacter Mme Lemoine en priorité. Intervention sous 4h maximum.",
    logiciels_versions: [{"logiciel":"Comète","versions":["1.5.2","1.5.3"]},{"logiciel":"Comète Link","versions":["1.9.0","1.10.0"]}],
    connexions_serveur: [{id:gid(),mode:"Bureau à distance",ip:"192.168.1.10",port:"3389",teamviewer:"",mdp:"Admin2026!",commentaire:"Serveur principal"},{id:gid(),mode:"TeamViewer",ip:"",port:"",teamviewer:"1 234 567 890",mdp:"tv#secure",commentaire:"Accès maintenance"}],
    contacts: [
      { id: gid(), nom: "Lemoine", prenom: "Claire", fonction: "Directrice RH", fixe1: "01 44 55 66 78", fixe2: "", mobile1: "06 12 34 56 78", mobile2: "", email: "c.lemoine@yopmail.com", observation: "Interlocutrice principale" },
      { id: gid(), nom: "Dubois", prenom: "Marc", fonction: "Resp. Exploitation", fixe1: "01 44 55 66 80", fixe2: "", mobile1: "06 22 33 44 55", mobile2: "", email: "m.dubois@yopmail.com", observation: "" }
    ]},
  { id: gid(), nom: "TORANN FRANCE", adresse: "8 Avenue de la Défense, 92400 Courbevoie", tel: "01 55 66 77 88", email: "info@yopmail.com", serveur: "srv-tf-prod",
    connexions_serveur: [],
    logiciels_versions: [{"logiciel":"Comète","versions":["1.5.3"]},{"logiciel":"Comète Web","versions":["1"]},{"logiciel":"Comète BI","versions":["février 2026"]}],
    contacts: [
      { id: gid(), nom: "Petit", prenom: "Nathalie", fonction: "DSI", fixe1: "01 55 66 77 90", fixe2: "", mobile1: "06 11 22 33 44", mobile2: "07 55 66 77 88", email: "n.petit@yopmail.com", observation: "Disponible le matin" }
    ]},
  { id: gid(), nom: "SIS PARIS", adresse: "120 Boulevard Haussmann, 75008 Paris", tel: "01 42 33 44 55", email: "contact@yopmail.com", serveur: "srv-sis-p",
    connexions_serveur: [],
    logiciels_versions: [{"logiciel":"Comète","versions":["1.5.1","1.5.2"]},{"logiciel":"Comète BI","versions":["juin 2025"]}],
    contacts: [
      { id: gid(), nom: "Garcia", prenom: "Antoine", fonction: "Chef de projet SI", fixe1: "01 42 33 44 60", fixe2: "", mobile1: "06 44 55 66 77", mobile2: "", email: "a.garcia@yopmail.com", observation: "" }
    ]},
  { id: gid(), nom: "GORON", adresse: "25 Rue du Faubourg Saint-Antoine, 75011 Paris", tel: "01 43 44 55 66", email: "contact@yopmail.com", serveur: "srv-goron", connexions_serveur: [],
    logiciels_versions: [{"logiciel":"Comète","versions":["1.5.3"]},{"logiciel":"Comète Link","versions":["1.10.0"]}], contacts: [
      { id: gid(), nom: "Moreau", prenom: "Sandrine", fonction: "Responsable Planning", fixe1: "01 43 44 55 70", fixe2: "", mobile1: "06 77 88 99 00", mobile2: "", email: "s.moreau@yopmail.com", observation: "" }
  ] },
  { id: gid(), nom: "SIS Biarritz", adresse: "3 Allée des Tamaris, 64200 Biarritz", tel: "05 59 22 33 44", email: "contact@yopmail.com", serveur: "", connexions_serveur: [],
    logiciels_versions: [{"logiciel":"Comète","versions":["1.5.2"]},{"logiciel":"Comète Web","versions":["1"]}], contacts: [] },
  { id: gid(), nom: "SECURIT DOG MAN", adresse: "42 Route de Bayonne, 40100 Dax", tel: "05 58 11 22 33", email: "info@yopmail.com", serveur: "", connexions_serveur: [],
    logiciels_versions: [], contacts: [] },
];

const INIT_LOGICIELS = [
  { id: gid(), nom: "Comète", versions: [{id:gid(),nom:"1.5.1"},{id:gid(),nom:"1.5.2"},{id:gid(),nom:"1.5.3"}], categories: [
    {id:gid(),nom:"Planning"},{id:gid(),nom:"Facturation"},{id:gid(),nom:"Contrats"},
    {id:gid(),nom:"RH / Salariés"},{id:gid(),nom:"Paramétrage"},{id:gid(),nom:"Droits & Habilitations"},{id:gid(),nom:"Autre"}
  ]},
  { id: gid(), nom: "Comète Link", versions: [{id:gid(),nom:"1.9.0"},{id:gid(),nom:"1.10.0"}], categories: [
    {id:gid(),nom:"Synchronisation"},{id:gid(),nom:"Pointages"},{id:gid(),nom:"Notifications"},
    {id:gid(),nom:"Paramétrage"},{id:gid(),nom:"Autre"}
  ]},
  { id: gid(), nom: "Comète Web", versions: [{id:gid(),nom:"1"}], categories: [
    {id:gid(),nom:"Portail agent"},{id:gid(),nom:"Portail client"},{id:gid(),nom:"Affichage / UI"},
    {id:gid(),nom:"Paramétrage"},{id:gid(),nom:"Autre"}
  ]},
  { id: gid(), nom: "Comète BI", versions: [{id:gid(),nom:"juin 2025"},{id:gid(),nom:"février 2026"}], categories: [
    {id:gid(),nom:"Tableaux de bord"},{id:gid(),nom:"Requêtes"},{id:gid(),nom:"Export données"},
    {id:gid(),nom:"Paramétrage"},{id:gid(),nom:"Autre"}
  ]},
];

const INIT_STATUTS = [
  { id: gid(), nom: "Ouvert", ordre: 1 },{ id: gid(), nom: "En cours", ordre: 2 },
  { id: gid(), nom: "En attente client", ordre: 3 },
  { id: gid(), nom: "En attente correction", ordre: 4 },
  { id: gid(), nom: "En attente développement", ordre: 5 },
  { id: gid(), nom: "Clos", ordre: 6 },
];

const INIT_USERS = [
  { id: gid(), nom: "BEJARANO", prenom: "Thomas", email: "t.bejarano@yopmail.com", role: "Admin", avatar: "", password: "pmh2026", windowsId: "tbejarano" },
  { id: gid(), nom: "LACOSTE", prenom: "Patricia", email: "p.lacoste@yopmail.com", role: "Support Fonctionnel", avatar: "", password: "pmh2026", windowsId: "placoste" },
  { id: gid(), nom: "DE FEYDEAU", prenom: "François-Régis", email: "fr.defeydeau@yopmail.com", role: "Développement", avatar: "", password: "pmh2026", windowsId: "frdefeydeau" },
  { id: gid(), nom: "CREMONT", prenom: "Axel", email: "a.cremont@yopmail.com", role: "Support Technique", avatar: "", password: "pmh2026", windowsId: "acremont" },
  { id: gid(), nom: "GUERIN", prenom: "Vincent", email: "v.guerin@yopmail.com", role: "Consultant", avatar: "", password: "pmh2026", windowsId: "vguerin" },
  { id: gid(), nom: "COSTA", prenom: "David", email: "d.costa@yopmail.com", role: "Commerce", avatar: "", password: "pmh2026", windowsId: "dcosta" },
  { id: gid(), nom: "DA COSTA", prenom: "Victor", email: "v.dacosta@yopmail.com", role: "Administration", avatar: "", password: "pmh2026", windowsId: "vdacosta" },
];
const USER_ROLES=["Admin","Développement","Support Fonctionnel","Support Technique","Consultant","Commerce","Administration"];

const PRIORITES = ["Normale","Haute","Critique"];
const INIT_TYPES = [
  {id:gid(),nom:"Demande fonctionnelle"},{id:gid(),nom:"Demande d'évolution"},
  {id:gid(),nom:"Mise à jour"},{id:gid(),nom:"Installation"},{id:gid(),nom:"Incident technique"},
];

/* ─── Icons ─── */
const Ic = ({d,size=18,color="currentColor",...p}) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>{typeof d==="string"?<path d={d}/>:d}</svg>;
const Plus=p=><Ic {...p} d="M12 5v14M5 12h14"/>;
const Search=p=><Ic {...p} d={<><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></>}/>;
const ChevD=p=><Ic {...p} d="M6 9l6 6 6-6"/>;
const ChevU=p=><Ic {...p} d="M18 15l-6-6-6 6"/>;
const XI=p=><Ic {...p} d="M18 6L6 18M6 6l12 12"/>;
const Edit=p=><Ic {...p} d={<><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></>}/>;
const Trash=p=><Ic {...p} d={<><path d="M3 6h18"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/><path d="M10 11v6M14 11v6"/></>}/>;
const Folder=p=><Ic {...p} d={<><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></>}/>;
const Back=p=><Ic {...p} d="M19 12H5M12 19l-7-7 7-7"/>;
const Save=p=><Ic {...p} d={<><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/></>}/>;
const Msg=p=><Ic {...p} d={<><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></>}/>;
const Sun=p=><Ic {...p} d={<><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></>}/>;
const Moon=p=><Ic {...p} d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>;
const Gear=p=><Ic {...p} d={<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></>}/>;
const Users=p=><Ic {...p} d={<><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></>}/>;
const UserIc=p=><Ic {...p} d={<><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></>}/>;
const BuildIc=p=><Ic {...p} d={<><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/></>}/>;
const TagIc=p=><Ic {...p} d={<><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><circle cx="7" cy="7" r="1"/></>}/>;
const GitIc=p=><Ic {...p} d={<><circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 012 2v7M6 9v12"/></>}/>;
const ArchiveIc=p=><Ic {...p} d={<><path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/></>}/>;

/* ─── Reusable UI ─── */
const Badge = ({label,color}) => <span style={{display:"inline-block",padding:"2px 10px",borderRadius:4,fontSize:11,fontWeight:700,letterSpacing:".4px",textTransform:"uppercase",background:color+"18",color,border:`1px solid ${color}44`}}>{label}</span>;
const ValWrap = ({show,children}) => (
  <div style={{position:"relative"}}>
    {show&&<div style={{position:"absolute",top:-32,left:12,zIndex:10,background:"#ef4444",color:"#fff",fontSize:10,fontWeight:600,padding:"4px 10px",borderRadius:8,whiteSpace:"nowrap",boxShadow:"0 2px 8px #ef444444",animation:"fadeInUp .3s ease"}}>Tu m'as oublié 😢<div style={{position:"absolute",bottom:-5,left:14,width:0,height:0,borderLeft:"6px solid transparent",borderRight:"6px solid transparent",borderTop:"6px solid #ef4444"}}/></div>}
    <div style={show?{borderRadius:6,boxShadow:"0 0 0 2px #ef4444"}:{}}>{children}</div>
  </div>
);
const sColor = s => ({"Ouvert":"#3b82f6","En cours":"#f59e0b","En attente client":"#a855f7","En attente correction":"#ec4899","En attente développement":"#6366f1","Clos":"#22c55e"}[s]||"#64748b");
const pColor = p => ({"Basse":"#64748b","Normale":"#3b82f6","Haute":"#f59e0b","Critique":"#ef4444"}[p]||"#64748b");

const Sel = ({label,value,onChange,options,required,placeholder="— Sélectionner —",noEmpty,selectStyle:sx}) => (
  <div style={{display:"flex",flexDirection:"column",gap:4}}>
    {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
    <div style={{position:"relative"}}>
      <select value={value} onChange={e=>onChange(e.target.value)} required={required} style={{width:"100%",padding:"8px 32px 8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:13,appearance:"none",cursor:"pointer",outline:"none",...sx}}>
        {!noEmpty&&<option value="">{placeholder}</option>}
        {options.map(o=>{const v=typeof o==="string"?o:o.value;const l=typeof o==="string"?o:o.label;return <option key={v} value={v}>{l}</option>;})}
      </select>
      <ChevD size={14} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:sx?.color||"var(--c-muted)"}}/>
    </div>
  </div>
);

/* Searchable select — sorted alphabetically, with inline search */
const SearchSel = ({label,value,onChange,options,required,placeholder="— Sélectionner —"}) => {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState("");
  const ref=useState(null);
  const sorted=[...options].sort((a,b)=>{const la=(typeof a==="string"?a:a.label).toLowerCase(),lb=(typeof b==="string"?b:b.label).toLowerCase();return la<lb?-1:la>lb?1:0;});
  const filt=sorted.filter(o=>{const l=(typeof o==="string"?o:o.label).toLowerCase();return !q||l.includes(q.toLowerCase());});
  const displayVal=value?(sorted.find(o=>(typeof o==="string"?o:o.value)===value)?((o)=>typeof o==="string"?o:o.label)(sorted.find(o=>(typeof o==="string"?o:o.value)===value)):value):"";

  // Close on outside click
  const wrapRef=useState(null);
  const handleBlur=(e)=>{setTimeout(()=>{const el=document.activeElement;if(wrapRef[0]&&!wrapRef[0].contains(el))setOpen(false);},150);};

  return(
    <div style={{display:"flex",flexDirection:"column",gap:4,position:"relative"}} ref={el=>wrapRef[0]=el} onBlur={handleBlur}>
      {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
      <div style={{position:"relative"}}>
        <div onClick={()=>{setOpen(!open);setQ("");}} style={{width:"100%",padding:"8px 32px 8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:value?"var(--c-text)":"var(--c-muted)",fontSize:13,cursor:"pointer",minHeight:35,display:"flex",alignItems:"center",userSelect:"none"}}>
          {displayVal||placeholder}
        </div>
        <ChevD size={14} style={{position:"absolute",right:10,top:"50%",transform:`translateY(-50%) rotate(${open?180:0}deg)`,pointerEvents:"none",color:"var(--c-muted)",transition:"transform .15s"}}/>
      </div>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:80,marginTop:2,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 8px 24px #00000033",maxHeight:220,display:"flex",flexDirection:"column"}}>
          <div style={{padding:"6px 8px",borderBottom:"1px solid var(--c-border)"}}>
            <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher…" style={{width:"100%",padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {value&&<div onClick={()=>{onChange("");setOpen(false);}} style={{padding:"7px 10px",fontSize:12,cursor:"pointer",color:"var(--c-muted)",fontStyle:"italic",borderBottom:"1px solid var(--c-border)"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>{placeholder}</div>}
            {filt.length===0&&<div style={{padding:"12px 10px",fontSize:12,color:"var(--c-muted)",textAlign:"center",fontStyle:"italic"}}>Aucun résultat</div>}
            {filt.map(o=>{const v=typeof o==="string"?o:o.value;const l=typeof o==="string"?o:o.label;const active=v===value;return(
              <div key={v} onClick={()=>{onChange(v);setOpen(false);setQ("");}} style={{padding:"7px 10px",fontSize:12,cursor:"pointer",fontWeight:active?600:400,color:active?"var(--c-accent)":"var(--c-text)",background:"transparent"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>{l}</div>
            );})}
          </div>
        </div>
      )}
    </div>
  );
};
const Inp = ({label,value,onChange,required,type="text",spellCheck:sc,...r}) => (
  <div style={{display:"flex",flexDirection:"column",gap:4}}>
    {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
    <input type={type} value={value} onChange={e=>onChange(e.target.value)} required={required} spellCheck={sc} lang={sc?"fr":undefined} style={{padding:"8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:13,outline:"none"}} {...r}/>
  </div>
);
const TA = ({label,value,onChange,rows=4,required,spellCheck:sc}) => (
  <div style={{display:"flex",flexDirection:"column",gap:4}}>
    {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
    <textarea value={value} onChange={e=>onChange(e.target.value)} rows={rows} required={required} spellCheck={sc} lang={sc?"fr":undefined} style={{padding:"8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:13,outline:"none",resize:"vertical",fontFamily:"inherit",lineHeight:1.55}}/>
  </div>
);
const Btn = ({children,onClick,variant="primary",small,style:sx,...rest}) => {
  const base={display:"flex",alignItems:"center",gap:6,borderRadius:8,fontWeight:700,fontSize:small?11:12,cursor:"pointer",border:"none",whiteSpace:"nowrap",transition:"filter .15s"};
  const pad=small?"5px 10px":"7px 16px";
  const styles={
    primary:{...base,padding:pad,background:"var(--c-accent)",color:"#fff",boxShadow:"0 2px 8px #1f6feb33"},
    ghost:{...base,padding:pad,background:"transparent",color:"var(--c-text)",border:"1px solid var(--c-border)"},
    danger:{...base,padding:pad,background:"transparent",color:"#ef4444",border:"1px solid #ef444444"},
    success:{...base,padding:pad,background:"#22c55e",color:"#fff"},
  };
  return <button onClick={onClick} style={{...(styles[variant]||styles.primary),...sx}} onMouseOver={e=>e.currentTarget.style.filter="brightness(1.15)"} onMouseOut={e=>e.currentTarget.style.filter="none"} {...rest}>{children}</button>;
};
const Card = ({children,style:s}) => <div style={{padding:20,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",...s}}>{children}</div>;

/* ─── Priority select with colored options ─── */
const PrioSel = ({label,value,onChange,options,required}) => {
  const [open,setOpen]=useState(false);
  const wrapRef=useState(null);
  const handleBlur=()=>{setTimeout(()=>{if(wrapRef[0]&&!wrapRef[0].contains(document.activeElement))setOpen(false);},150);};
  const bg=v=>v==="Critique"?"#ef4444":v==="Haute"?"#f59e0b":null;
  const selBg=bg(value);
  return(
    <div style={{display:"flex",flexDirection:"column",gap:4,position:"relative"}} ref={el=>wrapRef[0]=el} onBlur={handleBlur}>
      {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
      <div style={{position:"relative"}}>
        <div onClick={()=>setOpen(!open)} style={{width:"100%",padding:"8px 32px 8px 10px",borderRadius:6,border:selBg?`1px solid ${selBg}`:"1px solid var(--c-border)",background:selBg||"var(--c-input)",color:selBg?"#fff":"var(--c-text)",fontSize:13,fontWeight:selBg?700:400,cursor:"pointer",minHeight:35,display:"flex",alignItems:"center",userSelect:"none"}}>
          {value||"—"}
        </div>
        <ChevD size={14} style={{position:"absolute",right:10,top:"50%",transform:`translateY(-50%) rotate(${open?180:0}deg)`,pointerEvents:"none",color:selBg?"#fff":"var(--c-muted)",transition:"transform .15s"}}/>
      </div>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:80,marginTop:2,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 8px 24px #00000033",overflow:"hidden"}}>
          {options.map(o=>{const optBg=bg(o);const active=o===value;return(
            <div key={o} onClick={()=>{onChange(o);setOpen(false);}} style={{padding:"8px 12px",fontSize:12,cursor:"pointer",fontWeight:active?700:500,background:optBg||"transparent",color:optBg?"#fff":active?"var(--c-accent)":"var(--c-text)",transition:"filter .1s"}} onMouseOver={e=>e.currentTarget.style.filter="brightness(1.12)"} onMouseOut={e=>e.currentTarget.style.filter="none"}>{o}</div>
          );})}
        </div>
      )}
    </div>
  );
};

/* ─── Multi-select filter dropdown ─── */
const MultiSel = ({value=[],onChange,options,placeholder="Tous",searchable,openId,setOpenId,id}) => {
  const isOpen=openId===id;
  const [q,setQ]=useState("");
  const wrapRef=useRef(null);
  useEffect(()=>{
    if(!isOpen)return;
    const handler=e=>{if(wrapRef.current&&!wrapRef.current.contains(e.target))setOpenId(null);};
    document.addEventListener("mousedown",handler);
    return()=>document.removeEventListener("mousedown",handler);
  },[isOpen,setOpenId]);
  const toggleOpen=()=>{if(isOpen){setOpenId(null);}else{setOpenId(id);setQ("");}};
  const toggle=v=>{onChange(value.includes(v)?value.filter(x=>x!==v):[...value,v]);};
  const allSelected=value.length===options.length;
  const noneSelected=value.length===0;
  const display=noneSelected?placeholder:value.length===1?value[0]:`${value.length} sélectionnés`;
  const filtered=searchable&&q?options.filter(o=>o.toLowerCase().includes(q.toLowerCase())):options;
  return(
    <div style={{position:"relative"}} ref={wrapRef}>
      <div onClick={toggleOpen} style={{padding:"8px 28px 8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:noneSelected?"var(--c-muted)":"var(--c-text)",fontSize:12,cursor:"pointer",minWidth:120,whiteSpace:"nowrap",userSelect:"none",display:"flex",alignItems:"center"}}>
        {display}
      </div>
      <ChevD size={12} style={{position:"absolute",right:8,top:"50%",transform:`translateY(-50%) rotate(${isOpen?180:0}deg)`,pointerEvents:"none",color:"var(--c-muted)",transition:"transform .15s"}}/>
      {isOpen&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:80,marginTop:2,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 8px 24px #00000033",maxHeight:260,display:"flex",flexDirection:"column",minWidth:160}}>
          {searchable&&<div style={{padding:"6px 8px",borderBottom:"1px solid var(--c-border)"}}><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher…" style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:11,outline:"none"}}/></div>}
          <div style={{display:"flex",gap:4,padding:"6px 8px",borderBottom:"1px solid var(--c-border)"}}>
            {!allSelected&&<button onClick={()=>onChange([...options])} style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"transparent",color:"var(--c-accent)",fontSize:10,fontWeight:600,cursor:"pointer"}}>Tout sélectionner</button>}
            {!noneSelected&&<button onClick={()=>onChange([])} style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"transparent",color:"var(--c-muted)",fontSize:10,fontWeight:600,cursor:"pointer"}}>Tout désélectionner</button>}
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {filtered.map(o=>{const checked=value.includes(o);return(
              <div key={o} onClick={()=>toggle(o)} style={{padding:"6px 10px",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:8,color:"var(--c-text)"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                <div style={{width:14,height:14,borderRadius:3,border:checked?"none":"1.5px solid var(--c-muted)",background:checked?"var(--c-accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{checked&&<Ic size={10} color="#fff" d="M20 6L9 17l-5-5"/>}</div>
                {o}
              </div>
            );})}
            {filtered.length===0&&<div style={{padding:"10px",fontSize:11,color:"var(--c-muted)",textAlign:"center",fontStyle:"italic"}}>Aucun résultat</div>}
          </div>
        </div>
      )}
    </div>
  );
};

const MenuIc=p=><Ic {...p} d={<><path d="M3 12h18M3 6h18M3 18h18"/></>}/>;

/* ─── Contact chip selector — chips inside the field ─── */
const ContactChipSel = ({contacts=[],onChange,options,placeholder,clientContacts=[],onContactClick,onRemove}) => {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState("");
  const wrapRef=useState(null);
  const handleBlur=()=>{setTimeout(()=>{if(wrapRef[0]&&!wrapRef[0].contains(document.activeElement))setOpen(false);},150);};
  const sorted=[...options].sort((a,b)=>{const la=(typeof a==="string"?a:a.label).toLowerCase(),lb=(typeof b==="string"?b:b.label).toLowerCase();return la<lb?-1:la>lb?1:0;});
  const filt=sorted.filter(o=>{const l=(typeof o==="string"?o:o.label).toLowerCase();return !q||l.includes(q.toLowerCase());});
  const add=v=>{if(!contacts.includes(v))onChange([...contacts,v]);setOpen(false);setQ("");};
  const remove=i=>{const removed=contacts[i];onChange(contacts.filter((_,j)=>j!==i));if(onRemove)onRemove(removed);};
  const chipColor=(cn)=>{
    const ct=clientContacts.find(c=>`${(c.prenom||"").charAt(0).toUpperCase()+((c.prenom||"").slice(1).toLowerCase())} ${(c.nom||"").toUpperCase()}`===cn);
    if(!ct)return{bg:"var(--c-accent)",border:"var(--c-accent)"};
    const hasEmail=!!ct.email?.trim();
    const hasFonction=!!ct.fonction?.trim();
    if(!hasEmail)return{bg:"#ef4444",border:"#dc2626"}; // rouge = pas d'email (critique)
    if(!hasFonction)return{bg:"#f59e0b",border:"#d97706"}; // jaune = pas de fonction
    return{bg:"var(--c-accent)",border:"var(--c-accent)"}; // bleu = tout OK
  };
  return(
    <div style={{position:"relative"}} ref={el=>wrapRef[0]=el} onBlur={handleBlur}>
      <div onClick={()=>setOpen(!open)} style={{width:"100%",padding:"4px 32px 4px 6px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",minHeight:35,display:"flex",alignItems:"center",flexWrap:"wrap",gap:4,cursor:"pointer",position:"relative"}}>
        {contacts.map((cn,i)=>{const col=chipColor(cn);return(
          <span key={i} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 10px",borderRadius:5,background:col.bg,border:`1px solid ${col.border}`,color:"#fff",fontSize:12,fontWeight:600,lineHeight:1.4,whiteSpace:"nowrap"}}>
            <span onClick={e=>{e.stopPropagation();if(onContactClick)onContactClick(cn);}} style={{cursor:"pointer",textDecoration:"underline",textDecorationStyle:"dotted",textUnderlineOffset:2}}>{cn}</span>
            <button onClick={e=>{e.stopPropagation();remove(i);}} style={{background:"none",border:"none",color:"#fff",cursor:"pointer",padding:0,lineHeight:1,fontSize:14,opacity:.8,marginLeft:2}}>&times;</button>
          </span>
        );})}
        {contacts.length===0&&<span style={{color:"var(--c-muted)",fontSize:12,padding:"2px 4px"}}>{placeholder}</span>}
        <ChevD size={12} style={{position:"absolute",right:10,top:"50%",transform:`translateY(-50%) rotate(${open?180:0}deg)`,pointerEvents:"none",color:"var(--c-muted)",transition:"transform .15s"}}/>
      </div>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:80,marginTop:2,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 8px 24px #00000033",maxHeight:220,display:"flex",flexDirection:"column"}}>
          <div style={{padding:"6px 8px",borderBottom:"1px solid var(--c-border)"}}>
            <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher…" style={{width:"100%",padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {filt.length===0&&<div style={{padding:"12px 10px",fontSize:12,color:"var(--c-muted)",textAlign:"center",fontStyle:"italic"}}>Aucun contact disponible</div>}
            {filt.map(o=>{const v=typeof o==="string"?o:o.value;const l=typeof o==="string"?o:o.label;return(
              <div key={v} onClick={()=>add(v)} style={{padding:"7px 10px",fontSize:12,cursor:"pointer",color:"var(--c-text)",background:"transparent"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>{l}</div>
            );})}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Assignee select with avatars ─── */
const AssigneeSel = ({label,value,onChange,users,required,currentUserId}) => {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState("");
  const wrapRef=useState(null);
  const handleBlur=()=>{setTimeout(()=>{if(wrapRef[0]&&!wrapRef[0].contains(document.activeElement))setOpen(false);},150);};
  const selUser=value?users.find(u=>u.id===value):null;
  const curUser=currentUserId?users.find(u=>u.id===currentUserId):null;
  const filtered=users.filter(u=>{if(u.archived)return false;if(!q)return true;const name=`${u.prenom} ${u.nom}`.toLowerCase();return name.includes(q.toLowerCase());});
  const showAssignMe=currentUserId&&value!==currentUserId;
  return(
    <div style={{display:"flex",flexDirection:"column",gap:4,position:"relative"}} ref={el=>wrapRef[0]=el} onBlur={handleBlur}>
      {label&&<label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>{label}{required&&<span style={{color:"#ef4444"}}> *</span>}</label>}
      <div style={{position:"relative"}}>
        <div onClick={()=>{setOpen(!open);setQ("");}} style={{width:"100%",padding:"4px 32px 4px 8px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:selUser?"var(--c-text)":"var(--c-muted)",fontSize:13,cursor:"pointer",minHeight:35,display:"flex",alignItems:"center",gap:8,userSelect:"none"}}>
          {selUser?<><Avatar user={selUser} size={22}/><span>{selUser.prenom} {selUser.nom}</span></>:"— Sélectionner —"}
        </div>
        <ChevD size={14} style={{position:"absolute",right:10,top:"50%",transform:`translateY(-50%) rotate(${open?180:0}deg)`,pointerEvents:"none",color:"var(--c-muted)",transition:"transform .15s"}}/>
      </div>
      {open&&(
        <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:80,marginTop:2,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 8px 24px #00000033",maxHeight:260,display:"flex",flexDirection:"column"}}>
          {showAssignMe&&curUser&&(
            <div onClick={()=>{onChange(currentUserId);setOpen(false);}} style={{padding:"8px 10px",display:"flex",alignItems:"center",gap:8,cursor:"pointer",borderBottom:"1px solid var(--c-border)",background:"var(--c-accent)08"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-accent)18"} onMouseOut={e=>e.currentTarget.style.background="var(--c-accent)08"}>
              <Avatar user={curUser} size={20}/>
              <span style={{fontSize:11,fontWeight:700,color:"var(--c-accent)"}}>M'assigner le dossier</span>
            </div>
          )}
          <div style={{padding:"6px 8px",borderBottom:"1px solid var(--c-border)"}}>
            <input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Rechercher…" style={{width:"100%",padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {value&&<div onClick={()=>{onChange("");setOpen(false);}} style={{padding:"7px 10px",fontSize:12,cursor:"pointer",color:"var(--c-muted)",fontStyle:"italic",borderBottom:"1px solid var(--c-border)"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>— Aucun —</div>}
            {filtered.length===0&&<div style={{padding:"12px 10px",fontSize:12,color:"var(--c-muted)",textAlign:"center",fontStyle:"italic"}}>Aucun résultat</div>}
            {filtered.map(u=>{const active=u.id===value;return(
              <div key={u.id} onClick={()=>{onChange(u.id);setOpen(false);setQ("");}} style={{padding:"6px 10px",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:8,fontWeight:active?600:400,color:active?"var(--c-accent)":"var(--c-text)",background:"transparent"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                <Avatar user={u} size={22}/><span>{u.prenom} {u.nom}</span>{u.role&&<span style={{fontSize:10,color:"var(--c-muted)",marginLeft:"auto"}}>{u.role}</span>}
              </div>
            );})}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── Avatar ─── */
const avatarColors=["#3b82f6","#ef4444","#f59e0b","#22c55e","#a855f7","#ec4899","#14b8a6","#f97316"];
const Avatar = ({user,size=28}) => {
  if(!user)return <div style={{width:size,height:size,borderRadius:"50%",background:"var(--c-border)"}}/>; 
  const initials=`${(user.prenom||"")[0]||""}${(user.nom||"")[0]||""}`.toUpperCase();
  const colorIdx=(user.nom||"").length%avatarColors.length;
  if(user.avatar)return <img src={user.avatar} style={{width:size,height:size,borderRadius:"50%",objectFit:"cover"}} title={`${user.prenom} ${user.nom}`}/>;
  return <div title={`${user.prenom} ${user.nom}`} style={{width:size,height:size,borderRadius:"50%",background:avatarColors[colorIdx],color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.38,fontWeight:700,letterSpacing:".5px",flexShrink:0}}>{initials}</div>;
};

/* ─── Confetti burst ─── */
const fireConfetti=(e)=>{
  const rect=e.currentTarget.getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  const colors=["#22c55e","#4ade80","#86efac","#fbbf24","#f59e0b","#3b82f6","#a855f7","#ec4899"];
  for(let i=0;i<28;i++){
    const el=document.createElement("div");
    const sz=Math.random()*6+3;
    const angle=Math.random()*Math.PI*2;
    const dist=Math.random()*80+40;
    const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist;
    const rot=Math.random()*360;
    Object.assign(el.style,{position:"fixed",left:cx+"px",top:cy+"px",width:sz+"px",height:sz+"px",borderRadius:Math.random()>.5?"50%":"2px",background:colors[Math.floor(Math.random()*colors.length)],pointerEvents:"none",zIndex:"9999",transform:"translate(-50%,-50%)",transition:`all ${.4+Math.random()*.4}s cubic-bezier(.15,.8,.3,1.2)`,opacity:"1"});
    document.body.appendChild(el);
    requestAnimationFrame(()=>{el.style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${rot}deg)`;el.style.opacity="0";});
    setTimeout(()=>el.remove(),900);
  }
};
const StatCard = ({label,value,color,icon}) => (
  <div style={{padding:"14px 18px",borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",display:"flex",alignItems:"center",gap:14,flex:1,minWidth:150}}>
    <div style={{width:38,height:38,borderRadius:8,background:color+"16",display:"flex",alignItems:"center",justifyContent:"center",color,flexShrink:0}}>{icon}</div>
    <div><div style={{fontSize:22,fontWeight:800,color:"var(--c-text)",lineHeight:1.1}}>{value}</div><div style={{fontSize:11,color:"var(--c-muted)",fontWeight:500,marginTop:2}}>{label}</div></div>
  </div>
);

/* ─── Commentaires ─── */
const Commentaires = ({items,onChange,users=[],onTag,loggedUser}) => {
  const [draft,setDraft]=useState("");const [editId,setEditId]=useState(null);const [editText,setEditText]=useState("");
  const [mentionOpen,setMentionOpen]=useState(false);const [mentionQ,setMentionQ]=useState("");const [mentionIdx,setMentionIdx]=useState(0);
  const inputRef=useRef(null);
  const mentionUsers=users.filter(u=>{if(!mentionQ)return true;const q=mentionQ.toLowerCase();return u.prenom.toLowerCase().includes(q)||u.nom.toLowerCase().includes(q);});
  const myName=loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"Support";
  const handleDraftChange=e=>{
    const v=e.target.value;setDraft(v);
    const cur=e.target.selectionStart;
    const before=v.substring(0,cur);
    const atIdx=before.lastIndexOf("@");
    if(atIdx>=0&&(atIdx===0||before[atIdx-1]===" ")){
      const q=before.substring(atIdx+1);
      if(!q.includes(" ")||q.length<20){setMentionQ(q);setMentionOpen(true);setMentionIdx(0);return;}
    }
    setMentionOpen(false);
  };
  const insertMention=u=>{
    const cur=inputRef.current?.selectionStart||draft.length;
    const before=draft.substring(0,cur);
    const atIdx=before.lastIndexOf("@");
    const tag=`@${u.prenom} ${u.nom}`;
    const newDraft=draft.substring(0,atIdx)+tag+" "+draft.substring(cur);
    setDraft(newDraft);setMentionOpen(false);
    setTimeout(()=>{if(inputRef.current){const pos=atIdx+tag.length+1;inputRef.current.selectionStart=pos;inputRef.current.selectionEnd=pos;inputRef.current.focus();}},10);
  };
  const handleKeyDown=e=>{
    if(mentionOpen&&mentionUsers.length>0){
      if(e.key==="ArrowDown"){e.preventDefault();setMentionIdx(i=>(i+1)%mentionUsers.length);}
      else if(e.key==="ArrowUp"){e.preventDefault();setMentionIdx(i=>(i-1+mentionUsers.length)%mentionUsers.length);}
      else if(e.key==="Enter"||e.key==="Tab"){e.preventDefault();insertMention(mentionUsers[mentionIdx]);}
      else if(e.key==="Escape"){setMentionOpen(false);}
    }
  };
  const add=()=>{
    if(!draft.trim())return;
    const tagRegex=/@([\w\u00C0-\u024F-]+\s[\w\u00C0-\u024F-]+)/g;let match;
    while((match=tagRegex.exec(draft))!==null){
      const fullName=match[1];
      const taggedUser=users.find(u=>`${u.prenom} ${u.nom}`===fullName);
      if(taggedUser&&onTag)onTag(taggedUser,draft.trim());
    }
    onChange([...items,{id:gid(),texte:draft.trim(),date:new Date().toISOString(),auteur:myName,auteurId:loggedUser?.id||""}]);setDraft("");
  };
  const remove=id=>onChange(items.filter(c=>c.id!==id));
  const startEdit=c=>{setEditId(c.id);setEditText(c.texte);};
  const saveEdit=()=>{onChange(items.map(c=>c.id===editId?{...c,texte:editText}:c));setEditId(null);};
  const renderText=txt=>{
    if(!txt)return null;
    const regex=/@([\w\u00C0-\u024F-]+\s[\w\u00C0-\u024F-]+)/g;
    const parts=[];let last=0;let m;
    while((m=regex.exec(txt))!==null){
      if(m.index>last)parts.push({type:"text",val:txt.substring(last,m.index)});
      parts.push({type:"mention",val:m[0],name:m[1]});
      last=m.index+m[0].length;
    }
    if(last<txt.length)parts.push({type:"text",val:txt.substring(last)});
    return parts.map((p,i)=>{
      if(p.type==="mention"){
        const mu=users.find(u=>`${u.prenom} ${u.nom}`===p.name);
        return <span key={i} style={{display:"inline-flex",alignItems:"center",gap:3,padding:"1px 6px",borderRadius:4,background:"#ffffff33",fontWeight:600,verticalAlign:"middle"}}>{mu&&<Avatar user={mu} size={14}/>}{p.val}</span>;
      }
      return <span key={i}>{p.val}</span>;
    });
  };
  const getAuteurUser=c=>{const u=users.find(u=>`${u.prenom} ${u.nom}`===c.auteur||u.id===c.auteurId);return u||null;};
  return (
    <div style={{display:"flex",flexDirection:"column",gap:8}}>
      <label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>Commentaires ({items.length})</label>
      {items.length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucun commentaire</p>}
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {items.map(c=>{
          const isMine=c.auteurId===loggedUser?.id||c.auteur===myName;
          const au=getAuteurUser(c);
          return(
          <div key={c.id} style={{display:"flex",gap:8,flexDirection:isMine?"row-reverse":"row",alignItems:"flex-start"}}>
            <div style={{flexShrink:0,marginTop:2}}>{au?<Avatar user={au} size={24}/>:<div style={{width:24,height:24,borderRadius:"50%",background:"var(--c-border)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"var(--c-muted)"}}>{(c.auteur||"?")[0]}</div>}</div>
            <div style={{maxWidth:"80%"}}>
              <div style={{padding:"8px 12px",borderRadius:isMine?"12px 2px 12px 12px":"2px 12px 12px 12px",background:isMine?"var(--c-accent)":"var(--c-comment-bg)",border:isMine?"none":"1px solid var(--c-border)",color:isMine?"#fff":"var(--c-text)",fontSize:12}}>
                {editId===c.id?(
                  <div style={{display:"flex",gap:6}}>
                    <textarea value={editText} onChange={e=>setEditText(e.target.value)} rows={2} style={{flex:1,padding:"4px 8px",borderRadius:4,border:"1px solid "+(isMine?"#ffffff44":"var(--c-border)"),background:isMine?"#ffffff22":"var(--c-input)",color:isMine?"#fff":"var(--c-text)",fontSize:12,resize:"vertical",fontFamily:"inherit",lineHeight:1.5}}/>
                    <button onClick={saveEdit} style={{background:isMine?"#ffffff33":"var(--c-accent)",color:"#fff",border:"none",borderRadius:4,padding:"4px 10px",fontSize:11,fontWeight:600,cursor:"pointer"}}>OK</button>
                  </div>
                ):(
                  <span style={{lineHeight:1.5,whiteSpace:"pre-wrap"}}>{renderText(c.texte)}</span>
                )}
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6,marginTop:3,flexDirection:isMine?"row-reverse":"row"}}>
                <span style={{fontSize:9,color:"var(--c-muted)"}}>{c.auteur} — {fmtDT(c.date)}</span>
                {isMine&&editId!==c.id&&<span style={{display:"flex",gap:3}}>
                  <button onClick={()=>startEdit(c)} style={{background:"none",border:"none",cursor:"pointer",padding:1,color:"var(--c-muted)"}}><Edit size={11}/></button>
                  <button onClick={()=>remove(c.id)} style={{background:"none",border:"none",cursor:"pointer",padding:1,color:"var(--c-muted)"}}><Trash size={11}/></button>
                </span>}
              </div>
            </div>
          </div>
        );})}
      </div>
      <div style={{display:"flex",gap:6,alignItems:"flex-end"}}>
        <div style={{flex:1,position:"relative"}}>
          <textarea ref={inputRef} placeholder="Commentaire… (tapez @ pour mentionner)" value={draft} onChange={handleDraftChange} onKeyDown={handleKeyDown} onBlur={()=>setTimeout(()=>setMentionOpen(false),200)} spellCheck lang="fr" rows={2} style={{width:"100%",padding:"7px 8px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,resize:"vertical",fontFamily:"inherit",lineHeight:1.5}}/>
          {mentionOpen&&mentionUsers.length>0&&(
            <div style={{position:"absolute",bottom:"100%",left:0,right:0,marginBottom:4,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-card)",boxShadow:"0 -4px 16px #00000022",maxHeight:180,overflowY:"auto",zIndex:20}}>
              {mentionUsers.map((u,i)=>(
                <div key={u.id} onMouseDown={e=>{e.preventDefault();insertMention(u);}} style={{padding:"6px 10px",fontSize:12,cursor:"pointer",display:"flex",alignItems:"center",gap:8,background:i===mentionIdx?"var(--c-row-hover)":"transparent",color:"var(--c-text)"}} onMouseOver={()=>setMentionIdx(i)}>
                  <Avatar user={u} size={20}/><span style={{fontWeight:500}}>{u.prenom} {u.nom}</span><span style={{fontSize:10,color:"var(--c-muted)",marginLeft:"auto"}}>{u.role}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <Btn onClick={add} small><Plus size={13}/> Ajouter</Btn>
      </div>
    </div>
  );
};

/* ─── Confirm Modal ─── */
const ConfirmModal = ({show,title,message,onConfirm,onCancel,confirmLabel="Supprimer",cancelLabel="Annuler",altAction,altLabel}) => {
  if(!show)return null;
  return(
    <>
      <div onClick={onCancel} style={{position:"fixed",inset:0,background:"#00000055",zIndex:200}}/>
      <div style={{position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",zIndex:201,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:12,padding:24,minWidth:0,maxWidth:440,width:"calc(100vw - 32px)",boxShadow:"0 16px 48px #00000044"}}>
        <div style={{fontWeight:700,fontSize:15,marginBottom:10,color:"var(--c-text)"}}>{title}</div>
        <div style={{fontSize:13,color:"var(--c-muted)",lineHeight:1.6,marginBottom:18,whiteSpace:"pre-wrap"}}>{message}</div>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end",flexWrap:"wrap"}}>
          <Btn onClick={onCancel} variant="ghost" small>{cancelLabel}</Btn>
          {altAction&&<Btn onClick={altAction} small>{altLabel}</Btn>}
          {onConfirm&&<Btn onClick={onConfirm} variant="danger" small>{confirmLabel}</Btn>}
        </div>
      </div>
    </>
  );
};

/* ═══════════════════════════════════════════════════
   ADMIN PANELS
   ═══════════════════════════════════════════════════ */
const SimpleCRUD = ({title,items,setItems,fields=["nom"],checkUsage}) => {
  const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});
  const [modal,setModal]=useState(null);
  const startAdd=()=>{const d={id:gid()};fields.forEach(f=>d[f]="");setDraft(d);setEditId("__new__");};
  const startEdit=item=>{setDraft({...item});setEditId(item.id);};
  const save=()=>{if(!draft[fields[0]]?.trim())return;if(editId==="__new__")setItems(p=>[...p,draft]);else setItems(p=>p.map(i=>i.id===editId?draft:i));setEditId(null);};
  const tryDel=item=>{
    const used=checkUsage?checkUsage(item):false;
    if(used)setModal({type:"used",item,message:`Cet élément est rattaché à des dossiers existants et ne peut pas être supprimé.\n\nVoulez-vous l'archiver à la place ?`});
    else setModal({type:"confirm",item,message:`Êtes-vous sûr de vouloir supprimer "${item[fields[0]]}" ?`});
  };
  const confirmDel=()=>{const id=modal.item.id;setItems(p=>p.filter(i=>i.id!==id));if(editId===id)setEditId(null);setModal(null);};
  const archiveInstead=()=>{const id=modal.item.id;setItems(p=>p.map(i=>i.id===id?{...i,archived:true}:i));setModal(null);};
  return (
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?confirmDel:null} onCancel={()=>setModal(null)} altAction={modal?.type==="used"?archiveInstead:null} altLabel="Archiver"/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>{title}</h3>
        <Btn onClick={startAdd} small><Plus size={14}/> Ajouter</Btn>
      </div>
      <Card><table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
          {fields.map(f=><th key={f} style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>{f}</th>)}
          <th style={{width:80}}/>
        </tr></thead>
        <tbody>
          {items.map(item=>(
            <tr key={item.id} style={{borderBottom:"1px solid var(--c-border)",opacity:item.archived?.6:1}}>
              {editId===item.id?fields.map(f=><td key={f} style={{padding:"6px 10px"}}><input value={draft[f]||""} onChange={e=>setDraft(d=>({...d,[f]:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>):fields.map(f=><td key={f} style={{padding:"8px 10px",fontSize:13}}>{item[f]}{f===fields[0]&&item.archived?<span style={{marginLeft:6,fontSize:10,color:"var(--c-muted)",fontStyle:"italic"}}>(archivé)</span>:null}</td>)}
              <td style={{padding:"6px 10px",textAlign:"right"}}>
                {editId===item.id?<Btn onClick={save} small>OK</Btn>:(
                  <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                    <button onClick={()=>startEdit(item)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={14}/></button>
                    <button onClick={()=>tryDel(item)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={14}/></button>
                  </span>
                )}
              </td>
            </tr>
          ))}
          {editId==="__new__"&&(
            <tr style={{borderBottom:"1px solid var(--c-border)"}}>
              {fields.map(f=><td key={f} style={{padding:"6px 10px"}}><input value={draft[f]||""} onChange={e=>setDraft(d=>({...d,[f]:e.target.value}))} placeholder={f} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&save()}/></td>)}
              <td style={{padding:"6px 10px",textAlign:"right"}}><Btn onClick={save} small>OK</Btn></td>
            </tr>
          )}
        </tbody>
      </table></Card>
    </div>
  );
};

const StatutsCRUD = ({statuts,setStatuts,dossiers:dos}) => {
  const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});
  const [modal,setModal]=useState(null);
  const sorted=[...statuts].sort((a,b)=>a.ordre-b.ordre);
  const startAdd=()=>{setDraft({id:gid(),nom:"",ordre:sorted.length+1});setEditId("__new__");};
  const startEdit=s=>{setDraft({...s});setEditId(s.id);};
  const save=()=>{if(!draft.nom?.trim())return;if(editId==="__new__")setStatuts(p=>[...p,{...draft,ordre:Number(draft.ordre)}]);else setStatuts(p=>p.map(s=>s.id===editId?{...draft,ordre:Number(draft.ordre)}:s));setEditId(null);};
  const tryDel=s=>{
    const used=dos.some(d=>d.statut===s.nom);
    if(used)setModal({type:"used",id:s.id,name:s.nom,message:`Le statut "${s.nom}" est utilisé dans des dossiers existants et ne peut pas être supprimé.`});
    else setModal({type:"confirm",id:s.id,name:s.nom,message:`Êtes-vous sûr de vouloir supprimer le statut "${s.nom}" ?`});
  };
  const confirmDel=()=>{const id=modal.id;setStatuts(p=>p.filter(s=>s.id!==id));if(editId===id)setEditId(null);setModal(null);};
  const moveUp=idx=>{if(idx===0)return;const a=sorted[idx],b=sorted[idx-1];setStatuts(p=>p.map(s=>s.id===a.id?{...s,ordre:b.ordre}:s.id===b.id?{...s,ordre:a.ordre}:s));};
  const moveDown=idx=>{if(idx>=sorted.length-1)return;const a=sorted[idx],b=sorted[idx+1];setStatuts(p=>p.map(s=>s.id===a.id?{...s,ordre:b.ordre}:s.id===b.id?{...s,ordre:a.ordre}:s));};
  return (
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?confirmDel:null} onCancel={()=>setModal(null)}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>Statuts & Workflow</h3>
        <Btn onClick={startAdd} small><Plus size={14}/> Ajouter</Btn>
      </div>
      <Card>
        <p style={{fontSize:11,color:"var(--c-muted)",margin:"0 0 12px"}}>Utilisez les flèches pour définir l'ordre logique du workflow de traitement des dossiers.</p>
        <div style={{display:"flex",flexDirection:"column",gap:6}}>
          {sorted.map((s,i)=>(
            <div key={s.id} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:8,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)"}}>
              <span style={{width:28,height:28,borderRadius:6,background:sColor(s.nom)+"22",color:sColor(s.nom),display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,flexShrink:0}}>{s.ordre}</span>
              <div style={{display:"flex",flexDirection:"column",gap:2,marginRight:4}}>
                <button onClick={()=>moveUp(i)} disabled={i===0} style={{background:"none",border:"none",cursor:i===0?"default":"pointer",padding:0,color:i===0?"var(--c-border)":"var(--c-muted)",lineHeight:1}}><ChevU size={14}/></button>
                <button onClick={()=>moveDown(i)} disabled={i>=sorted.length-1} style={{background:"none",border:"none",cursor:i>=sorted.length-1?"default":"pointer",padding:0,color:i>=sorted.length-1?"var(--c-border)":"var(--c-muted)",lineHeight:1}}><ChevD size={14}/></button>
              </div>
              {editId===s.id?(
                <div style={{flex:1,display:"flex",gap:6}}>
                  <input value={draft.nom} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} style={{flex:1,padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&save()}/>
                  <Btn onClick={save} small>OK</Btn>
                </div>
              ):(
                <>
                  <span style={{flex:1,fontSize:13,fontWeight:600}}><Badge label={s.nom} color={sColor(s.nom)}/></span>
                  <span style={{display:"flex",gap:4}}>
                    <button onClick={()=>startEdit(s)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={14}/></button>
                    <button onClick={()=>tryDel(s)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={14}/></button>
                  </span>
                </>
              )}
            </div>
          ))}
          {editId==="__new__"&&(
            <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",borderRadius:8,background:"var(--c-comment-bg)",border:"1px dashed var(--c-accent)"}}>
              <span style={{width:28,height:28,borderRadius:6,background:"var(--c-accent)22",color:"var(--c-accent)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,flexShrink:0}}>{draft.ordre}</span>
              <input value={draft.nom} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom du statut" style={{flex:1,padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&save()}/>
              <Btn onClick={save} small>OK</Btn>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

/* ── Logiciels with embedded categories ── */
const LogicielsCRUD = ({logiciels,setLogiciels,dossiers:dos}) => {
  const [sel,setSel]=useState(null);
  const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});
  const [catEditId,setCatEditId]=useState(null);const [catDraft,setCatDraft]=useState({});
  const [modal,setModal]=useState(null);
  const logiciel=logiciels.find(l=>l.id===sel);

  const startAddLog=()=>{setDraft({id:gid(),nom:"",versions:[],categories:[]});setEditId("__new__");setSel(null);};
  const startEditLog=l=>{setDraft({...l});setEditId(l.id);};
  const saveLog=()=>{if(!draft.nom?.trim())return;if(editId==="__new__")setLogiciels(p=>[...p,draft]);else setLogiciels(p=>p.map(l=>l.id===editId?{...l,nom:draft.nom}:l));setEditId(null);};
  const tryDelLog=l=>{
    const used=dos.some(d=>d.logiciel===l.nom);
    if(used)setModal({type:"used",target:"log",id:l.id,name:l.nom,message:`Le logiciel "${l.nom}" est rattaché à des dossiers existants et ne peut pas être supprimé.`});
    else setModal({type:"confirm",target:"log",id:l.id,name:l.nom,message:`Êtes-vous sûr de vouloir supprimer le logiciel "${l.nom}" et toutes ses catégories ?`});
  };
  const confirmDelLog=()=>{const id=modal.id;setLogiciels(p=>p.filter(l=>l.id!==id));if(sel===id)setSel(null);setModal(null);};

  const startAddCat=()=>{setCatDraft({id:gid(),nom:""});setCatEditId("__new__");};
  const startEditCat=c=>{setCatDraft({...c});setCatEditId(c.id);};
  const saveCat=()=>{if(!catDraft.nom?.trim())return;setLogiciels(p=>p.map(l=>{if(l.id!==sel)return l;const cats=catEditId==="__new__"?[...l.categories,catDraft]:l.categories.map(c=>c.id===catEditId?catDraft:c);return{...l,categories:cats};}));setCatEditId(null);};
  const tryDelCat=c=>{
    const logNom=logiciel?.nom;
    const used=dos.some(d=>d.logiciel===logNom&&d.categorie===c.nom);
    if(used)setModal({type:"used",target:"cat",id:c.id,name:c.nom,message:`La catégorie "${c.nom}" est rattachée à des dossiers existants et ne peut pas être supprimée.`});
    else setModal({type:"confirm",target:"cat",id:c.id,name:c.nom,message:`Êtes-vous sûr de vouloir supprimer la catégorie "${c.nom}" ?`});
  };
  const confirmDelCat=()=>{const cid=modal.id;setLogiciels(p=>p.map(l=>l.id===sel?{...l,categories:l.categories.filter(c=>c.id!==cid)}:l));setModal(null);};

  const [verEditId,setVerEditId]=useState(null);const [verDraft,setVerDraft]=useState({});
  const startAddVer=()=>{setVerDraft({id:gid(),nom:""});setVerEditId("__new__");};
  const startEditVer=v=>{setVerDraft({...v});setVerEditId(v.id);};
  const saveVer=()=>{if(!verDraft.nom?.trim())return;setLogiciels(p=>p.map(l=>{if(l.id!==sel)return l;const vers=verEditId==="__new__"?[...(l.versions||[]),verDraft]:(l.versions||[]).map(v=>v.id===verEditId?verDraft:v);return{...l,versions:vers};}));setVerEditId(null);};
  const tryDelVer=v=>{
    const logNom=logiciel?.nom;
    const used=dos.some(d=>d.logiciel===logNom&&d.version===v.nom);
    if(used)setModal({type:"used",target:"ver",id:v.id,name:v.nom,message:`La version "${v.nom}" est utilisée dans des dossiers existants et ne peut pas être supprimée.`});
    else setModal({type:"confirm",target:"ver",id:v.id,name:v.nom,message:`Êtes-vous sûr de vouloir supprimer la version "${v.nom}" ?`});
  };
  const confirmDelVer=()=>{const vid=modal.id;setLogiciels(p=>p.map(l=>l.id===sel?{...l,versions:(l.versions||[]).filter(v=>v.id!==vid)}:l));setModal(null);};
  const [detailTab,setDetailTab]=useState("categories");

  if(sel&&logiciel) return(
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?(modal?.target==="cat"?confirmDelCat:modal?.target==="ver"?confirmDelVer:confirmDelLog):null} onCancel={()=>setModal(null)}/>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
        <Btn onClick={()=>{setSel(null);setCatEditId(null);setVerEditId(null);setDetailTab("categories");}} variant="ghost" small><Back size={14}/> Retour</Btn>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>{logiciel.nom}</h3>
      </div>
      {/* Tabs: Catégories / Versions */}
      <div style={{display:"flex",gap:0,marginBottom:12,borderBottom:"2px solid var(--c-border)"}}>
        {[{k:"categories",l:"Catégories"},{k:"versions",l:"Versions"}].map(t=>(
          <button key={t.k} onClick={()=>{setDetailTab(t.k);setCatEditId(null);setVerEditId(null);}} style={{padding:"8px 16px",background:"transparent",border:"none",borderBottom:detailTab===t.k?"2px solid var(--c-accent)":"2px solid transparent",marginBottom:-2,color:detailTab===t.k?"var(--c-accent)":"var(--c-muted)",fontWeight:detailTab===t.k?700:500,fontSize:12,cursor:"pointer"}}>{t.l} ({t.k==="categories"?logiciel.categories.length:(logiciel.versions||[]).length})</button>
        ))}
      </div>
      {detailTab==="categories"&&<>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:10}}>
        <Btn onClick={startAddCat} small><Plus size={13}/> Catégorie</Btn>
      </div>
      <Card>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>Nom</th>
            <th style={{width:80}}/>
          </tr></thead>
          <tbody>
            {logiciel.categories.map(c=>(
              <tr key={c.id} style={{borderBottom:"1px solid var(--c-border)"}}>
                {catEditId===c.id?<td style={{padding:"6px 10px"}}><input value={catDraft.nom||""} onChange={e=>setCatDraft(d=>({...d,nom:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveCat()}/></td>:<td style={{padding:"8px 10px",fontSize:13}}>{c.nom}</td>}
                <td style={{padding:"6px 10px",textAlign:"right"}}>
                  {catEditId===c.id?<Btn onClick={saveCat} small>OK</Btn>:(
                    <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                      <button onClick={()=>startEditCat(c)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={14}/></button>
                      <button onClick={()=>tryDelCat(c)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={14}/></button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {catEditId==="__new__"&&(
              <tr style={{borderBottom:"1px solid var(--c-border)"}}>
                <td style={{padding:"6px 10px"}}><input value={catDraft.nom||""} onChange={e=>setCatDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom de la catégorie" style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveCat()}/></td>
                <td style={{padding:"6px 10px",textAlign:"right"}}><Btn onClick={saveCat} small>OK</Btn></td>
              </tr>
            )}
            {logiciel.categories.length===0&&catEditId!=="__new__"&&<tr><td colSpan={2} style={{padding:16,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic",fontSize:12}}>Aucune catégorie</td></tr>}
          </tbody>
        </table>
      </Card>
      </>}
      {detailTab==="versions"&&<>
      <div style={{display:"flex",justifyContent:"flex-end",marginBottom:10}}>
        <Btn onClick={startAddVer} small><Plus size={13}/> Version</Btn>
      </div>
      <Card>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>Numéro de version</th>
            <th style={{width:80}}/>
          </tr></thead>
          <tbody>
            {(logiciel.versions||[]).map(v=>(
              <tr key={v.id} style={{borderBottom:"1px solid var(--c-border)"}}>
                {verEditId===v.id?<td style={{padding:"6px 10px"}}><input value={verDraft.nom||""} onChange={e=>setVerDraft(d=>({...d,nom:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveVer()}/></td>:<td style={{padding:"8px 10px",fontSize:13,fontFamily:"monospace"}}>{v.nom}</td>}
                <td style={{padding:"6px 10px",textAlign:"right"}}>
                  {verEditId===v.id?<Btn onClick={saveVer} small>OK</Btn>:(
                    <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                      <button onClick={()=>startEditVer(v)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={14}/></button>
                      <button onClick={()=>tryDelVer(v)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={14}/></button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {verEditId==="__new__"&&(
              <tr style={{borderBottom:"1px solid var(--c-border)"}}>
                <td style={{padding:"6px 10px"}}><input value={verDraft.nom||""} onChange={e=>setVerDraft(d=>({...d,nom:e.target.value}))} placeholder="Ex: 4.3.1" style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveVer()}/></td>
                <td style={{padding:"6px 10px",textAlign:"right"}}><Btn onClick={saveVer} small>OK</Btn></td>
              </tr>
            )}
            {(logiciel.versions||[]).length===0&&verEditId!=="__new__"&&<tr><td colSpan={2} style={{padding:16,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic",fontSize:12}}>Aucune version</td></tr>}
          </tbody>
        </table>
      </Card>
      </>}
    </div>
  );

  return(
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?confirmDelLog:null} onCancel={()=>setModal(null)}/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>Logiciels</h3>
        <Btn onClick={startAddLog} small><Plus size={14}/> Ajouter</Btn>
      </div>
      <Card>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>Nom</th>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>Catégories</th>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>Versions</th>
            <th style={{width:80}}/>
          </tr></thead>
          <tbody>
            {logiciels.map(l=>(
              <tr key={l.id} style={{borderBottom:"1px solid var(--c-border)",cursor:editId?"default":"pointer"}} onClick={()=>editId?null:setSel(l.id)} onMouseOver={e=>{if(!editId)e.currentTarget.style.background="var(--c-row-hover)";}} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                {editId===l.id?<td style={{padding:"6px 10px"}} onClick={e=>e.stopPropagation()}><input value={draft.nom||""} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveLog()}/></td>:<td style={{padding:"8px 10px",fontSize:13,fontWeight:600}}>{l.nom}</td>}
                {editId!==l.id&&<td style={{padding:"8px 10px",fontSize:12,color:"var(--c-accent)",fontWeight:600}}>{l.categories.length}</td>}
                {editId!==l.id&&<td style={{padding:"8px 10px",fontSize:12,color:"var(--c-muted)",fontFamily:"monospace"}}>{(l.versions||[]).length}</td>}
                {editId===l.id&&<td/> }{editId===l.id&&<td/>}
                <td style={{padding:"6px 10px",textAlign:"right"}} onClick={e=>e.stopPropagation()}>
                  {editId===l.id?<Btn onClick={saveLog} small>OK</Btn>:(
                    <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                      <button onClick={()=>startEditLog(l)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={14}/></button>
                      <button onClick={()=>tryDelLog(l)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={14}/></button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {editId==="__new__"&&(
              <tr style={{borderBottom:"1px solid var(--c-border)"}}>
                <td style={{padding:"6px 10px"}}><input value={draft.nom||""} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom du logiciel" style={{width:"100%",padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveLog()}/></td>
                <td/><td/><td style={{padding:"6px 10px",textAlign:"right"}}><Btn onClick={saveLog} small>OK</Btn></td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

const ClientsCRUD = ({clients,setClients,dossiers:dos,logiciels:allLogiciels}) => {
  const [sel,setSel]=useState(null);
  const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});
  const [cEditId,setCEditId]=useState(null);const [cDraft,setCDraft]=useState({});
  const [modal,setModal]=useState(null);
  const [clientSearch,setClientSearch]=useState("");
  const client=clients.find(c=>c.id===sel);

  // Listen for external navigation to a specific client
  useEffect(()=>{
    const handler=e=>{if(e.detail)setSel(e.detail);};
    window.addEventListener("pmh-open-client",handler);
    return()=>window.removeEventListener("pmh-open-client",handler);
  },[]);

  const startAddClient=()=>{setDraft({id:gid(),nom:"",adresse:"",tel:"",email:"",serveur:"",observationDossier:"",logiciels_versions:[],connexions_serveur:[],contacts:[]});setEditId("__new__");setSel(null);};
  const startEditClient=c=>{setDraft({...c});setEditId(c.id);};
  const saveClient=()=>{if(!draft.nom?.trim())return;if(editId==="__new__")setClients(p=>[...p,draft]);else setClients(p=>p.map(c=>{if(c.id!==editId)return c;return{...draft,contacts:c.contacts||draft.contacts,logiciels_versions:c.logiciels_versions||draft.logiciels_versions||[]};}));setEditId(null);};
  const tryDelClient=c=>{
    const used=dos.some(d=>d.client===c.nom);
    if(used)setModal({type:"used",target:"client",id:c.id,name:c.nom,message:`Le client "${c.nom}" est rattaché à des dossiers existants et ne peut pas être supprimé.\n\nVoulez-vous l'archiver à la place ?`});
    else setModal({type:"confirm",target:"client",id:c.id,name:c.nom,message:`Êtes-vous sûr de vouloir supprimer le client "${c.nom}" ?`});
  };
  const confirmDelClient=()=>{const id=modal.id;setClients(p=>p.filter(c=>c.id!==id));if(sel===id)setSel(null);if(editId===id)setEditId(null);setModal(null);};
  const archiveClient=()=>{const id=modal.id;setClients(p=>p.map(c=>c.id===id?{...c,archived:true}:c));setModal(null);};

  const startAddContact=()=>{setCDraft({id:gid(),nom:"",prenom:"",fonction:"",fixe1:"",fixe2:"",mobile1:"",mobile2:"",email:"",observation:""});setCEditId("__new__");};
  const startEditContact=ct=>{setCDraft({...ct});setCEditId(ct.id);};
  const saveContact=()=>{if(!cDraft.nom?.trim())return;setClients(p=>p.map(c=>{if(c.id!==sel)return c;const contacts=cEditId==="__new__"?[...c.contacts,cDraft]:c.contacts.map(ct=>ct.id===cEditId?cDraft:ct);return{...c,contacts};}));setCEditId(null);};
  const tryDelContact=ct=>{
    const clientObj=clients.find(c=>c.id===sel);
    const ctName=`${ct.prenom} ${ct.nom}`;
    const used=clientObj&&dos.some(d=>d.client===clientObj.nom&&d.contact&&d.contact.includes(ct.nom));
    if(used)setModal({type:"used",target:"contact",id:ct.id,name:ctName,message:`Le contact "${ctName}" est rattaché à des dossiers existants et ne peut pas être supprimé.\n\nVoulez-vous l'archiver à la place ?`});
    else setModal({type:"confirm",target:"contact",id:ct.id,name:ctName,message:`Êtes-vous sûr de vouloir supprimer le contact "${ctName}" ?`});
  };
  const confirmDelContact=()=>{const ctId=modal.id;setClients(p=>p.map(c=>c.id===sel?{...c,contacts:c.contacts.filter(ct=>ct.id!==ctId)}:c));setModal(null);};
  const archiveContact=()=>{const ctId=modal.id;setClients(p=>p.map(c=>c.id===sel?{...c,contacts:c.contacts.map(ct=>ct.id===ctId?{...ct,archived:true}:ct)}:c));setModal(null);};

  if(sel&&client) return (
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?(modal?.target==="client"?confirmDelClient:confirmDelContact):null} onCancel={()=>setModal(null)} altAction={modal?.type==="used"?(modal?.target==="client"?archiveClient:archiveContact):null} altLabel="Archiver"/>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
        <Btn onClick={()=>{setSel(null);setCEditId(null);}} variant="ghost" small><Back size={14}/> Retour</Btn>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>Fiche client — {client.nom}</h3>
      </div>
      <Card style={{marginBottom:16}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          {[["Nom",client.nom],["Adresse",client.adresse],["Téléphone",client.tel],["Email",client.email],["Serveur",client.serveur]].map(([l,v],i)=>(
            <div key={i}><div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)",marginBottom:3}}>{l}</div><div style={{fontSize:13}}>{v||"—"}</div></div>
          ))}
        </div>
        <div style={{marginTop:12}}>
          <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)",marginBottom:4}}>Observation à afficher sur les dossiers</div>
          <textarea value={client.observationDossier||""} onChange={e=>{const v=e.target.value;setClients(p=>p.map(c=>c.id===sel?{...c,observationDossier:v}:c));}} rows={2} placeholder="Cette observation sera affichée en bandeau sur chaque dossier de ce client…" style={{width:"100%",padding:"8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,resize:"vertical",fontFamily:"inherit",lineHeight:1.5}} spellCheck lang="fr"/>
        </div>
      </Card>
      {/* Logiciels & Versions */}
      <Card style={{marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <h4 style={{margin:0,fontSize:14,fontWeight:700}}>Logiciels & Versions</h4>
          <Sel value="" onChange={v=>{if(!v)return;setClients(p=>p.map(c=>{if(c.id!==sel)return c;const lv=[...(c.logiciels_versions||[])];if(!lv.find(x=>x.logiciel===v))lv.push({logiciel:v,versions:[]});return{...c,logiciels_versions:lv};}));}} options={allLogiciels.filter(l=>!(client.logiciels_versions||[]).find(lv=>lv.logiciel===l.nom)).map(l=>l.nom)} placeholder="+ Ajouter un logiciel"/>
        </div>
        {(client.logiciels_versions||[]).length===0&&<div style={{padding:12,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic",fontSize:12}}>Aucun logiciel associé</div>}
        {(client.logiciels_versions||[]).map((lv,li)=>{
          const logObj=allLogiciels.find(l=>l.nom===lv.logiciel);
          const allVers=(logObj?.versions||[]).map(v=>v.nom);
          return(
            <div key={lv.logiciel} style={{padding:10,borderRadius:6,border:"1px solid var(--c-border)",marginBottom:8,background:"var(--c-comment-bg)"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                <span style={{fontWeight:600,fontSize:13}}>{lv.logiciel}</span>
                <button onClick={()=>setClients(p=>p.map(c=>c.id===sel?{...c,logiciels_versions:(c.logiciels_versions||[]).filter(x=>x.logiciel!==lv.logiciel)}:c))} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}} title="Retirer ce logiciel"><Trash size={13}/></button>
              </div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {allVers.map(vn=>{const active=lv.versions.includes(vn);return(
                  <button key={vn} onClick={()=>setClients(p=>p.map(c=>{if(c.id!==sel)return c;const newLV=(c.logiciels_versions||[]).map(x=>{if(x.logiciel!==lv.logiciel)return x;const vers=active?x.versions.filter(v=>v!==vn):[...x.versions,vn];return{...x,versions:vers};});return{...c,logiciels_versions:newLV};}))} style={{padding:"3px 8px",borderRadius:4,fontSize:11,fontFamily:"monospace",border:active?"1px solid var(--c-accent)":"1px solid var(--c-border)",background:active?"var(--c-accent)":"transparent",color:active?"#fff":"var(--c-muted)",cursor:"pointer",fontWeight:active?600:400}}>{vn}</button>
                );})}
                {allVers.length===0&&<span style={{fontSize:11,color:"var(--c-muted)",fontStyle:"italic"}}>Aucune version définie pour ce logiciel</span>}
              </div>
            </div>
          );
        })}
      </Card>
      {/* Connexions serveur */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <h4 style={{margin:0,fontSize:14,fontWeight:700}}>Connexions serveur ({(client.connexions_serveur||[]).length})</h4>
        <Btn onClick={()=>{const cx={id:gid(),mode:"",ip:"",port:"",teamviewer:"",mdp:"",commentaire:""};setClients(p=>p.map(c=>c.id===sel?{...c,connexions_serveur:[...(c.connexions_serveur||[]),cx]}:c));}} small><Plus size={13}/> Connexion</Btn>
      </div>
      <Card>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {(client.connexions_serveur||[]).length===0&&<div style={{padding:12,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic",fontSize:12}}>Aucune connexion serveur</div>}
          {(client.connexions_serveur||[]).map(cx=>(
            <div key={cx.id} style={{padding:10,borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-comment-bg)"}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:6}}>
                <div style={{display:"flex",flexDirection:"column",gap:2}}>
                  <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600}}>Mode</span>
                  <select value={cx.mode} onChange={e=>{const v=e.target.value;setClients(p=>p.map(c=>c.id===sel?{...c,connexions_serveur:(c.connexions_serveur||[]).map(x=>x.id===cx.id?{...x,mode:v}:x)}:c));}} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:11}}>
                    <option value="">— Mode —</option>
                    <option value="Bureau à distance">Bureau à distance</option>
                    <option value="TeamViewer">TeamViewer</option>
                    <option value="AnyDesk">AnyDesk</option>
                    <option value="SSH">SSH</option>
                    <option value="VPN">VPN</option>
                    <option value="Autre">Autre</option>
                  </select>
                </div>
                {[["IP","ip"],["Port","port"]].map(([lbl,fld])=>(
                  <div key={fld} style={{display:"flex",flexDirection:"column",gap:2}}>
                    <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600}}>{lbl}</span>
                    <input value={cx[fld]||""} onChange={e=>{const v=e.target.value;setClients(p=>p.map(c=>c.id===sel?{...c,connexions_serveur:(c.connexions_serveur||[]).map(x=>x.id===cx.id?{...x,[fld]:v}:x)}:c));}} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:11,fontFamily:"monospace"}}/>
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                {[["Code TeamViewer","teamviewer"],["Mot de passe","mdp"],["Commentaire","commentaire"]].map(([lbl,fld])=>(
                  <div key={fld} style={{display:"flex",flexDirection:"column",gap:2}}>
                    <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600}}>{lbl}</span>
                    <input value={cx[fld]||""} onChange={e=>{const v=e.target.value;setClients(p=>p.map(c=>c.id===sel?{...c,connexions_serveur:(c.connexions_serveur||[]).map(x=>x.id===cx.id?{...x,[fld]:v}:x)}:c));}} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:11}}/>
                  </div>
                ))}
              </div>
              <div style={{display:"flex",justifyContent:"flex-end",marginTop:6}}>
                <button onClick={()=>setClients(p=>p.map(c=>c.id===sel?{...c,connexions_serveur:(c.connexions_serveur||[]).filter(x=>x.id!==cx.id)}:c))} style={{background:"none",border:"none",cursor:"pointer",color:"#ef4444",fontSize:10,fontWeight:600,display:"flex",alignItems:"center",gap:3}}><Trash size={11}/> Supprimer</button>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <h4 style={{margin:0,fontSize:14,fontWeight:700}}>Contacts ({client.contacts.length})</h4>
        <Btn onClick={startAddContact} small><Plus size={13}/> Contact</Btn>
      </div>
      <Card>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {client.contacts.map(ct=>(
            <div key={ct.id} style={{padding:12,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-comment-bg)",opacity:ct.archived?.6:1}}>
              {cEditId===ct.id?(
                <div style={{display:"flex",flexDirection:"column",gap:6}}>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                    <input placeholder="Prénom" value={cDraft.prenom||""} onChange={e=>setCDraft(d=>({...d,prenom:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                    <input placeholder="Nom *" value={cDraft.nom||""} onChange={e=>setCDraft(d=>({...d,nom:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                    <input placeholder="Fonction" value={cDraft.fonction||""} onChange={e=>setCDraft(d=>({...d,fonction:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                    <input placeholder="Fixe 1" value={cDraft.fixe1||""} onChange={e=>setCDraft(d=>({...d,fixe1:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                    <input placeholder="Fixe 2" value={cDraft.fixe2||""} onChange={e=>setCDraft(d=>({...d,fixe2:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                    <input placeholder="Mobile 1" value={cDraft.mobile1||""} onChange={e=>setCDraft(d=>({...d,mobile1:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                    <input placeholder="Mobile 2" value={cDraft.mobile2||""} onChange={e=>setCDraft(d=>({...d,mobile2:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  </div>
                  <div><input placeholder="Email" value={cDraft.email||""} onChange={e=>setCDraft(d=>({...d,email:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:`1px solid ${!isEmailValid(cDraft.email)?"#ef4444":"var(--c-border)"}`,background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>{!isEmailValid(cDraft.email)&&<div style={{fontSize:10,color:"#ef4444",marginTop:2}}>Email invalide</div>}</div>
                  <input placeholder="Observation" value={cDraft.observation||""} onChange={e=>setCDraft(d=>({...d,observation:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  <div style={{display:"flex",gap:6,justifyContent:"flex-end"}}><Btn onClick={()=>setCEditId(null)} variant="ghost" small>Annuler</Btn><Btn onClick={saveContact} small>Enregistrer</Btn></div>
                </div>
              ):(
                <div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:13}}>{ct.prenom} {ct.nom}{ct.archived&&<span style={{marginLeft:6,fontSize:10,color:"var(--c-muted)",fontWeight:400,fontStyle:"italic"}}>(archivé)</span>}</div>
                      <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>{ct.fonction||"—"}</div>
                    </div>
                    <span style={{display:"flex",gap:4}}>
                      <button onClick={()=>setClients(p=>p.map(c=>c.id===sel?{...c,contacts:c.contacts.map(x=>x.id===ct.id?{...x,archived:!x.archived}:x)}:c))} title={ct.archived?"Désarchiver":"Archiver"} style={{background:"none",border:"none",cursor:"pointer",color:ct.archived?"#f59e0b":"var(--c-muted)",padding:2}}><ArchiveIc size={13}/></button>
                      <button onClick={()=>startEditContact(ct)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={13}/></button>
                      <button onClick={()=>tryDelContact(ct)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={13}/></button>
                    </span>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginTop:8,fontSize:11}}>
                    {ct.fixe1&&<div><span style={{color:"var(--c-muted)"}}>Fixe 1 :</span> {ct.fixe1}</div>}
                    {ct.fixe2&&<div><span style={{color:"var(--c-muted)"}}>Fixe 2 :</span> {ct.fixe2}</div>}
                    {ct.mobile1&&<div><span style={{color:"var(--c-muted)"}}>Mobile 1 :</span> {ct.mobile1}</div>}
                    {ct.mobile2&&<div><span style={{color:"var(--c-muted)"}}>Mobile 2 :</span> {ct.mobile2}</div>}
                    {ct.email&&<div style={{gridColumn:"1/-1"}}><span style={{color:"var(--c-muted)"}}>Email :</span> {ct.email}</div>}
                  </div>
                  {ct.observation&&<div style={{marginTop:6,fontSize:11,color:"var(--c-muted)",fontStyle:"italic"}}>{ct.observation}</div>}
                </div>
              )}
            </div>
          ))}
          {cEditId==="__new__"&&(
            <div style={{padding:12,borderRadius:8,border:"1px dashed var(--c-accent)",background:"var(--c-comment-bg)"}}>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                  <input placeholder="Prénom" value={cDraft.prenom||""} onChange={e=>setCDraft(d=>({...d,prenom:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  <input placeholder="Nom *" value={cDraft.nom||""} onChange={e=>setCDraft(d=>({...d,nom:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  <input placeholder="Fonction" value={cDraft.fonction||""} onChange={e=>setCDraft(d=>({...d,fonction:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                  <input placeholder="Fixe 1" value={cDraft.fixe1||""} onChange={e=>setCDraft(d=>({...d,fixe1:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  <input placeholder="Fixe 2" value={cDraft.fixe2||""} onChange={e=>setCDraft(d=>({...d,fixe2:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                  <input placeholder="Mobile 1" value={cDraft.mobile1||""} onChange={e=>setCDraft(d=>({...d,mobile1:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                  <input placeholder="Mobile 2" value={cDraft.mobile2||""} onChange={e=>setCDraft(d=>({...d,mobile2:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                </div>
                <div><input placeholder="Email" value={cDraft.email||""} onChange={e=>setCDraft(d=>({...d,email:e.target.value}))} style={{width:"100%",padding:"5px 8px",borderRadius:4,border:`1px solid ${!isEmailValid(cDraft.email)?"#ef4444":"var(--c-border)"}`,background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>{!isEmailValid(cDraft.email)&&<div style={{fontSize:10,color:"#ef4444",marginTop:2}}>Email invalide</div>}</div>
                <input placeholder="Observation" value={cDraft.observation||""} onChange={e=>setCDraft(d=>({...d,observation:e.target.value}))} style={{padding:"5px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                <div style={{display:"flex",gap:6,justifyContent:"flex-end"}}><Btn onClick={()=>setCEditId(null)} variant="ghost" small>Annuler</Btn><Btn onClick={saveContact} small>Créer</Btn></div>
              </div>
            </div>
          )}
          {client.contacts.length===0&&cEditId!=="__new__"&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0,textAlign:"center",padding:16}}>Aucun contact</p>}
        </div>
      </Card>
    </div>
  );

  return (
    <div>
      <ConfirmModal show={!!modal} title={modal?.type==="used"?"Suppression impossible":"Confirmer la suppression"} message={modal?.message||""} onConfirm={modal?.type==="confirm"?confirmDelClient:null} onCancel={()=>setModal(null)} altAction={modal?.type==="used"?archiveClient:null} altLabel="Archiver"/>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,gap:10,flexWrap:"wrap"}}>
        <h3 style={{margin:0,fontSize:16,fontWeight:700}}>Clients ({clients.length})</h3>
        <div style={{flex:1,maxWidth:280,position:"relative"}}>
          <Search size={13} style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)",color:"var(--c-muted)"}}/>
          <input placeholder="Rechercher un client…" value={clientSearch} onChange={e=>setClientSearch(e.target.value)} style={{width:"100%",padding:"6px 24px 6px 28px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
          {clientSearch&&<button onClick={()=>setClientSearch("")} style={{position:"absolute",right:6,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:0,display:"flex"}}><XI size={13}/></button>}
        </div>
        <Btn onClick={startAddClient} small><Plus size={14}/> Ajouter</Btn>
      </div>
      <Card>
        <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:700}}>
          <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
            {["Nom","Adresse","Téléphone","Email","Contacts",""].map(h=><th key={h} style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {clients.filter(c=>{if(!clientSearch)return true;const q=clientSearch.toLowerCase();return c.nom.toLowerCase().includes(q)||c.adresse?.toLowerCase().includes(q)||c.email?.toLowerCase().includes(q);}).map(c=>(
              <tr key={c.id} style={{borderBottom:"1px solid var(--c-border)",cursor:editId?"default":"pointer",opacity:c.archived?.6:1}} onClick={()=>editId?null:setSel(c.id)} onMouseOver={e=>{if(!editId)e.currentTarget.style.background="var(--c-row-hover)";}} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                {editId===c.id?["nom","adresse","tel","email"].map(f=><td key={f} style={{padding:"6px 8px"}} onClick={e=>e.stopPropagation()}><input value={draft[f]||""} onChange={e=>setDraft(d=>({...d,[f]:e.target.value}))} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveClient()}/></td>):(
                  <>
                    <td style={{padding:"8px 10px",fontSize:13,fontWeight:600}}>{c.nom}{c.archived&&<span style={{marginLeft:6,fontSize:10,color:"var(--c-muted)",fontWeight:400,fontStyle:"italic"}}>(archivé)</span>}</td>
                    <td style={{padding:"8px 10px",fontSize:12,maxWidth:200,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{c.adresse||"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12,whiteSpace:"nowrap"}}>{c.tel||"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12}}>{c.email||"—"}</td>
                  </>
                )}
                {editId!==c.id&&<td style={{padding:"8px 10px",fontSize:12,fontWeight:600,color:"var(--c-accent)"}}>{c.contacts.length}</td>}
                {editId===c.id&&<td/>}
                <td style={{padding:"6px 8px",textAlign:"right"}} onClick={e=>e.stopPropagation()}>
                  {editId===c.id?<Btn onClick={saveClient} small>OK</Btn>:(
                    <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                      <button onClick={()=>setClients(p=>p.map(x=>x.id===c.id?{...x,archived:!x.archived}:x))} title={c.archived?"Désarchiver":"Archiver"} style={{background:"none",border:"none",cursor:"pointer",color:c.archived?"#f59e0b":"var(--c-muted)",padding:2}}><ArchiveIc size={13}/></button>
                      <button onClick={()=>startEditClient(c)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={13}/></button>
                      <button onClick={()=>tryDelClient(c)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={13}/></button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
            {editId==="__new__"&&(
              <tr style={{borderBottom:"1px solid var(--c-border)"}}>
                {["nom","adresse","tel","email"].map(f=><td key={f} style={{padding:"6px 8px"}}><input value={draft[f]||""} onChange={e=>setDraft(d=>({...d,[f]:e.target.value}))} placeholder={f} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}} onKeyDown={e=>e.key==="Enter"&&saveClient()}/></td>)}
                <td/><td style={{padding:"6px 8px",textAlign:"right"}}><Btn onClick={saveClient} small>OK</Btn></td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};

/* ─── Contacts CRUD (admin global view) ─── */
const ContactsCRUD = ({clients,setClients,dossiers}) => {
  const [search,setSearch]=useState("");const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});
  // Flatten all contacts with client info
  const allContacts=[];
  clients.forEach(cl=>{(cl.contacts||[]).forEach(ct=>{allContacts.push({...ct,clientId:cl.id,clientNom:cl.nom});});});
  const filtered=allContacts.filter(ct=>{
    if(!search)return true;const q=search.toLowerCase();
    return ct.nom?.toLowerCase().includes(q)||ct.prenom?.toLowerCase().includes(q)||ct.email?.toLowerCase().includes(q)||ct.fonction?.toLowerCase().includes(q)||ct.clientNom?.toLowerCase().includes(q);
  });
  const startEdit=ct=>{setDraft({...ct});setEditId(ct.id);};
  const save=()=>{
    if(!draft.nom?.trim())return;
    setClients(p=>p.map(c=>c.id===draft.clientId?{...c,contacts:c.contacts.map(ct=>ct.id===draft.id?{...draft}:ct)}:c));
    setEditId(null);
  };
  const toggleArchive=ct=>{
    setClients(p=>p.map(c=>c.id===ct.clientId?{...c,contacts:c.contacts.map(x=>x.id===ct.id?{...x,archived:!x.archived}:x)}:c));
  };
  const tryDel=ct=>{
    const used=dossiers.some(d=>d.client===ct.clientNom&&(d.contacts||[]).some(cn=>cn.includes(ct.nom)));
    if(used){toggleArchive(ct);}else{
      setClients(p=>p.map(c=>c.id===ct.clientId?{...c,contacts:c.contacts.filter(x=>x.id!==ct.id)}:c));
    }
  };
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12,gap:10,flexWrap:"wrap"}}>
        <h2 style={{margin:0,fontSize:18,fontWeight:800}}>Contacts ({allContacts.length})</h2>
        <div style={{flex:1,maxWidth:300,position:"relative"}}>
          <Search size={13} style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)",color:"var(--c-muted)"}}/>
          <input placeholder="Rechercher un contact…" value={search} onChange={e=>setSearch(e.target.value)} style={{width:"100%",padding:"6px 24px 6px 28px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
          {search&&<button onClick={()=>setSearch("")} style={{position:"absolute",right:6,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:0,display:"flex"}}><XI size={13}/></button>}
        </div>
      </div>
      <Card>
        <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:800}}>
          <thead><tr style={{borderBottom:"2px solid var(--c-border)"}}>
            {["Nom","Fonction","Email","Téléphone","Client",""].map(h=><th key={h} style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:"var(--c-muted)"}}>{h}</th>)}
          </tr></thead>
          <tbody>
            {filtered.length===0&&<tr><td colSpan={6} style={{padding:20,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic"}}>Aucun contact trouvé</td></tr>}
            {filtered.map(ct=>(
              <tr key={ct.id} style={{borderBottom:"1px solid var(--c-border)",opacity:ct.archived?.5:1}}>
                {editId===ct.id?(
                  <>
                    <td style={{padding:"6px 8px"}}><div style={{display:"flex",gap:4}}><input value={draft.prenom||""} onChange={e=>setDraft(d=>({...d,prenom:e.target.value}))} placeholder="Prénom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/><input value={draft.nom||""} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></div></td>
                    <td style={{padding:"6px 8px"}}><input value={draft.fonction||""} onChange={e=>setDraft(d=>({...d,fonction:e.target.value}))} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>
                    <td style={{padding:"6px 8px"}}><input value={draft.email||""} onChange={e=>setDraft(d=>({...d,email:e.target.value}))} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>
                    <td style={{padding:"6px 8px"}}><input value={draft.mobile1||draft.fixe1||""} onChange={e=>setDraft(d=>({...d,mobile1:e.target.value}))} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>
                    <td style={{padding:"8px 10px",fontSize:12,color:"var(--c-muted)"}}>{ct.clientNom}</td>
                    <td style={{padding:"6px 8px",textAlign:"right"}}><Btn onClick={save} small>OK</Btn></td>
                  </>
                ):(
                  <>
                    <td style={{padding:"8px 10px",fontSize:13}}><span style={{fontWeight:600}}>{ct.prenom} {ct.nom}</span>{ct.archived&&<span style={{marginLeft:6,fontSize:10,color:"var(--c-muted)",fontStyle:"italic"}}>(archivé)</span>}</td>
                    <td style={{padding:"8px 10px",fontSize:12,color:"var(--c-muted)"}}>{ct.fonction||"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12}}>{ct.email?<span style={{color:isEmailValid(ct.email)?"var(--c-text)":"#ef4444"}}>{ct.email}</span>:"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12,whiteSpace:"nowrap"}}>{ct.mobile1||ct.fixe1||"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12}}><span style={{padding:"2px 8px",borderRadius:4,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)",fontSize:10,fontWeight:600}}>{ct.clientNom}</span></td>
                    <td style={{padding:"6px 8px",textAlign:"right"}}>
                      <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                        <button onClick={()=>toggleArchive(ct)} title={ct.archived?"Désarchiver":"Archiver"} style={{background:"none",border:"none",cursor:"pointer",color:ct.archived?"#f59e0b":"var(--c-muted)",padding:2}}><ArchiveIc size={13}/></button>
                        <button onClick={()=>startEdit(ct)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={13}/></button>
                        <button onClick={()=>tryDel(ct)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={13}/></button>
                      </span>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};

/* ─── Users CRUD ─── */
const UsersCRUD = ({users,setUsers,dossiers}) => {
  const [editId,setEditId]=useState(null);const [draft,setDraft]=useState({});const [modal,setModal]=useState(null);
  const startAdd=()=>{setDraft({id:gid(),nom:"",prenom:"",email:"",role:"Support Fonctionnel",avatar:"",password:"pmh2026",windowsId:""});setEditId("__new__");};
  const startEdit=u=>{setDraft({...u});setEditId(u.id);};
  const save=()=>{if(!draft.nom?.trim()||!draft.prenom?.trim())return;if(editId==="__new__")setUsers(p=>[...p,draft]);else setUsers(p=>p.map(u=>u.id===editId?{...draft}:u));setEditId(null);};
  const tryDel=u=>{const used=dossiers.some(d=>d.assignee===u.id);setModal({item:u,used});};
  const doDelete=u=>{setUsers(p=>p.filter(x=>x.id!==u.id));setModal(null);};
  const doArchive=u=>{setUsers(p=>p.map(x=>x.id===u.id?{...x,archived:!x.archived}:x));setModal(null);};
  return(
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <h2 style={{margin:0,fontSize:18,fontWeight:800}}>Utilisateurs ({users.length})</h2>
        <Btn onClick={startAdd} small><Plus size={14}/> Ajouter</Btn>
      </div>
      <ConfirmModal show={!!modal} title={`Supprimer ${modal?.item?.prenom} ${modal?.item?.nom} ?`} message={modal?.used?"Cet utilisateur est assigné à des dossiers. Vous pouvez l'archiver à la place.":"Êtes-vous sûr ?"} onConfirm={()=>doDelete(modal.item)} onCancel={()=>setModal(null)} altAction={modal?.used?()=>doArchive(modal.item):undefined} altLabel={modal?.used?"Archiver":""}/>
      <Card>
        <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse"}}>
          <thead><tr style={{borderBottom:"2px solid var(--c-border)"}}>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",color:"var(--c-muted)"}}>Utilisateur</th>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",color:"var(--c-muted)"}}>Email</th>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",color:"var(--c-muted)"}}>Rôle</th>
            <th style={{padding:"8px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",color:"var(--c-muted)"}}>ID Windows</th>
            <th style={{width:80}}/>
          </tr></thead>
          <tbody>
            {users.map(u=>(
              <tr key={u.id} style={{borderBottom:"1px solid var(--c-border)",opacity:u.archived?.5:1}}>
                {editId===u.id?(
                  <>
                    <td style={{padding:"6px 8px"}}>
                      <div style={{display:"flex",gap:4}}>
                        <input value={draft.prenom||""} onChange={e=>setDraft(d=>({...d,prenom:e.target.value}))} placeholder="Prénom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                        <input value={draft.nom||""} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                      </div>
                    </td>
                    <td style={{padding:"6px 8px"}}><input value={draft.email||""} onChange={e=>setDraft(d=>({...d,email:e.target.value}))} style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>
                    <td style={{padding:"6px 8px"}}><select value={draft.role||""} onChange={e=>setDraft(d=>({...d,role:e.target.value}))} style={{padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}>{USER_ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select></td>
                    <td style={{padding:"6px 8px"}}><input value={draft.windowsId||""} onChange={e=>setDraft(d=>({...d,windowsId:e.target.value}))} placeholder="ID Windows" style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,fontFamily:"monospace"}}/></td>
                    <td style={{padding:"6px 8px",textAlign:"right"}}><Btn onClick={save} small>OK</Btn></td>
                  </>
                ):(
                  <>
                    <td style={{padding:"8px 10px",fontSize:13}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <Avatar user={u} size={26}/>
                        <div><span style={{fontWeight:600}}>{u.prenom} {u.nom}</span>{u.archived&&<span style={{marginLeft:6,fontSize:10,color:"var(--c-muted)",fontStyle:"italic"}}>(archivé)</span>}</div>
                      </div>
                    </td>
                    <td style={{padding:"8px 10px",fontSize:12}}>{u.email||"—"}</td>
                    <td style={{padding:"8px 10px",fontSize:12}}><span style={{padding:"2px 8px",borderRadius:4,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)",fontSize:10,fontWeight:600}}>{u.role}</span></td>
                    <td style={{padding:"8px 10px",fontSize:11,fontFamily:"monospace",color:"var(--c-muted)"}}>{u.windowsId||"—"}</td>
                    <td style={{padding:"6px 8px",textAlign:"right"}}>
                      <span style={{display:"flex",gap:4,justifyContent:"flex-end"}}>
                        <button onClick={()=>doArchive(u)} title={u.archived?"Désarchiver":"Archiver"} style={{background:"none",border:"none",cursor:"pointer",color:u.archived?"#f59e0b":"var(--c-muted)",padding:2}}><ArchiveIc size={13}/></button>
                        <button onClick={()=>startEdit(u)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Edit size={13}/></button>
                        <button onClick={()=>tryDel(u)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><Trash size={13}/></button>
                      </span>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {editId==="__new__"&&(
              <tr style={{borderBottom:"1px solid var(--c-border)"}}>
                <td style={{padding:"6px 8px"}}><div style={{display:"flex",gap:4}}><input value={draft.prenom||""} onChange={e=>setDraft(d=>({...d,prenom:e.target.value}))} placeholder="Prénom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/><input value={draft.nom||""} onChange={e=>setDraft(d=>({...d,nom:e.target.value}))} placeholder="Nom" style={{flex:1,padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></div></td>
                <td style={{padding:"6px 8px"}}><input value={draft.email||""} onChange={e=>setDraft(d=>({...d,email:e.target.value}))} placeholder="Email" style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/></td>
                <td style={{padding:"6px 8px"}}><select value={draft.role||""} onChange={e=>setDraft(d=>({...d,role:e.target.value}))} style={{padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}>{USER_ROLES.map(r=><option key={r} value={r}>{r}</option>)}</select></td>
                <td style={{padding:"6px 8px"}}><input value={draft.windowsId||""} onChange={e=>setDraft(d=>({...d,windowsId:e.target.value}))} placeholder="ID Windows" style={{width:"100%",padding:"4px 6px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,fontFamily:"monospace"}}/></td>
                <td style={{padding:"6px 8px",textAlign:"right"}}><Btn onClick={save} small>OK</Btn></td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </Card>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   LOGIN PAGE
   ═══════════════════════════════════════════════════ */
const LoginPage = ({users,onLogin}) => {
  const [email,setEmail]=useState("");
  const [pwd,setPwd]=useState("");
  const [error,setError]=useState("");
  const [forgot,setForgot]=useState(false);
  const [forgotEmail,setForgotEmail]=useState("");
  const [forgotSent,setForgotSent]=useState(false);

  const phoneRef=useRef(null);
  const cordRef=useRef(null);
  const stateRef=useRef({y:0,vy:0,x:0,vx:0,dragging:false,dragY:0,dragX:0});
  const animRef=useRef(null);
  const SPRING=0.05,DAMP=0.88,REST_Y=25,SPRING_X=0.03,DAMP_X=0.92;

  const buildCoilPath=(totalH,xOff)=>{
    const coils=Math.max(3,Math.round(totalH/18));
    const segH=totalH/coils;
    const sx=20,ex=20+(xOff||0);
    let d=`M ${sx} 0`;
    for(let i=0;i<coils;i++){
      const t=(i+1)/coils;
      const currX=sx+(ex-sx)*t;
      const prevX=sx+(ex-sx)*(i/coils);
      const midX=(prevX+currX)/2;
      const yEnd=(i+1)*segH;
      const dir=i%2===0?1:-1;
      d+=` C ${midX+dir*11} ${i*segH+segH*0.33}, ${midX+dir*11} ${i*segH+segH*0.66}, ${currX} ${yEnd}`;
    }
    return d;
  };

  useEffect(()=>{
    const s=stateRef.current;s.y=-60;s.vy=7;s.x=15;s.vx=-3;
    const tick=()=>{
      if(!s.dragging){
        const dy=REST_Y-s.y;
        s.vy+=dy*SPRING;
        s.vy*=DAMP;
        s.y+=s.vy;
        s.vx+=(0-s.x)*SPRING_X;
        s.vx*=DAMP_X;
        s.x+=s.vx;
      }
      if(phoneRef.current){
        phoneRef.current.style.top=s.y+"px";
        phoneRef.current.style.transform=`translateX(calc(-50% + ${s.x}px)) rotate(${s.x*0.8}deg)`;
      }
      if(cordRef.current){
        const cordH=Math.max(4,s.y+18);
        const w=Math.max(80,Math.abs(s.x)*2+60);
        cordRef.current.setAttribute("viewBox",`${20-w/2} 0 ${w} ${cordH||1}`);
        cordRef.current.style.height=Math.max(1,cordH)+"px";
        cordRef.current.style.width=w+"px";
        cordRef.current.style.left=(20-w/2-12)+"px";
        cordRef.current.style.transform="none";
        const pathEl=cordRef.current.querySelector("path");
        if(pathEl)pathEl.setAttribute("d",buildCoilPath(Math.max(4,cordH),s.x));
      }
      animRef.current=requestAnimationFrame(tick);
    };
    animRef.current=requestAnimationFrame(tick);
    return()=>{if(animRef.current)cancelAnimationFrame(animRef.current);};
  },[]);

  const onPhonePointerDown=e=>{
    e.preventDefault();
    const s=stateRef.current;
    s.dragging=true;s.dragY=e.clientY-s.y;s.dragX=e.clientX-s.x;s.vy=0;s.vx=0;
    const onMove=ev=>{s.y=Math.max(-20,ev.clientY-s.dragY);s.x=ev.clientX-s.dragX;};
    const onUp=()=>{s.dragging=false;window.removeEventListener("pointermove",onMove);window.removeEventListener("pointerup",onUp);};
    window.addEventListener("pointermove",onMove);
    window.addEventListener("pointerup",onUp);
  };

  const tryLogin=()=>{
    const u=users.find(u=>u.email.toLowerCase()===email.toLowerCase().trim());
    if(!u||u.password!==pwd){setError("Email ou mot de passe incorrect");return;}
    if(u.archived){setError("Ce compte est désactivé. Contactez un administrateur.");return;}
    setError("");onLogin(u);
  };
  const sendForgot=()=>{
    const u=users.find(u=>u.email.toLowerCase()===forgotEmail.toLowerCase().trim());
    if(!u){setError("Aucun compte associé à cet email");return;}
    setError("");setForgotSent(true);
  };

  return(
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",background:"linear-gradient(135deg,#f0f4f8 0%,#e2e8f0 50%,#f0f4f8 100%)",fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",overflow:"hidden",position:"relative"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');*,*::before,*::after{box-sizing:border-box;}body{margin:0;}input::placeholder{color:#94a3b8;opacity:.7;}input:focus{border-color:#1f6feb!important;box-shadow:0 0 0 2px #1f6feb33;outline:none;}`}</style>

      {/* Hanging phone assembly */}
      <div style={{position:"absolute",top:0,left:"50%",marginLeft:-20,width:40,zIndex:10,pointerEvents:"none",height:"100%"}}>
        {/* Dynamic coiled cord — anchored to top-left of phone */}
        <svg ref={cordRef} width="40" height="30" viewBox="0 0 40 30" style={{position:"absolute",top:0,left:-12,overflow:"visible"}}>
          <path d={buildCoilPath(30)} fill="none" stroke="#a8a29e" strokeWidth="2.5" strokeLinecap="round"/>
        </svg>
        {/* 📞 emoji phone */}
        <div ref={phoneRef} onPointerDown={onPhonePointerDown} style={{position:"absolute",top:REST_Y,left:"50%",transform:"translateX(-50%)",pointerEvents:"auto",cursor:"grab",userSelect:"none",touchAction:"none",fontSize:36,lineHeight:1,filter:"drop-shadow(0 3px 8px #00000022)",transformOrigin:"8px 0"}}>📞</div>
      </div>

      {/* Content */}
      <div style={{width:"100%",maxWidth:380,display:"flex",flexDirection:"column",alignItems:"center",marginTop:100,position:"relative",zIndex:5,padding:"0 24px 24px"}}>
        {/* Title */}
        <div style={{display:"flex",alignItems:"baseline",gap:8,marginBottom:6}}>
          <span style={{fontWeight:900,fontSize:42,color:"#f97316",letterSpacing:"-2px",lineHeight:1}}>PMH</span>
          <span style={{fontSize:16,color:"#64748b",fontWeight:600}}>by IA</span>
        </div>
        <div style={{fontSize:12,color:"#64748b",marginBottom:32,letterSpacing:".5px"}}>Gestion du Support et des Développements Comète</div>

        {/* Login card */}
        <div style={{width:"100%",background:"#ffffff",border:"1px solid #e2e8f0",borderRadius:14,padding:"24px 20px",boxShadow:"0 16px 48px #0000000d"}}>
          {forgot?(
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div style={{fontSize:15,fontWeight:700,color:"#1e293b",marginBottom:4}}>Mot de passe oublié</div>
              {forgotSent?(
                <div style={{fontSize:13,color:"#22c55e",lineHeight:1.6,padding:"12px 0"}}>Un email de réinitialisation a été envoyé à <strong>{forgotEmail}</strong>. Vérifiez votre boîte de réception.</div>
              ):(
                <>
                  <div style={{fontSize:12,color:"#64748b",lineHeight:1.5}}>Saisissez votre adresse email. Un lien de réinitialisation vous sera envoyé.</div>
                  <input value={forgotEmail} onChange={e=>{setForgotEmail(e.target.value);setError("");}} placeholder="Email" type="email" style={{padding:"10px 12px",borderRadius:8,border:"1px solid #e2e8f0",background:"#ffffff",color:"#1e293b",fontSize:13}}/>
                  {error&&<div style={{fontSize:12,color:"#ef4444"}}>{error}</div>}
                  <button onClick={sendForgot} style={{padding:"10px",borderRadius:8,background:"#1f6feb",color:"#fff",border:"none",fontWeight:700,fontSize:13,cursor:"pointer"}}>Envoyer</button>
                </>
              )}
              <button onClick={()=>{setForgot(false);setError("");setForgotSent(false);}} style={{background:"none",border:"none",color:"#64748b",fontSize:12,cursor:"pointer",marginTop:4}}>← Retour à la connexion</button>
            </div>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div style={{fontSize:15,fontWeight:700,color:"#1e293b",marginBottom:4}}>Connexion</div>
              <input value={email} onChange={e=>{setEmail(e.target.value);setError("");}} placeholder="Email" type="email" style={{padding:"10px 12px",borderRadius:8,border:"1px solid #e2e8f0",background:"#ffffff",color:"#1e293b",fontSize:13}} onKeyDown={e=>e.key==="Enter"&&tryLogin()}/>
              <input value={pwd} onChange={e=>{setPwd(e.target.value);setError("");}} placeholder="Mot de passe" type="password" style={{padding:"10px 12px",borderRadius:8,border:"1px solid #e2e8f0",background:"#ffffff",color:"#1e293b",fontSize:13}} onKeyDown={e=>e.key==="Enter"&&tryLogin()}/>
              {error&&<div style={{fontSize:12,color:"#ef4444"}}>{error}</div>}
              <button onClick={tryLogin} style={{padding:"10px",borderRadius:8,background:"#1f6feb",color:"#fff",border:"none",fontWeight:700,fontSize:13,cursor:"pointer",boxShadow:"0 2px 12px #1f6feb44",transition:"filter .15s"}} onMouseOver={e=>e.currentTarget.style.filter="brightness(1.15)"} onMouseOut={e=>e.currentTarget.style.filter="none"}>Se connecter</button>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:2}}>
                <button onClick={()=>{setForgot(true);setError("");setForgotEmail(email);}} style={{background:"none",border:"none",color:"#64748b",fontSize:12,cursor:"pointer"}}>Mot de passe oublié ?</button>
                <button onClick={()=>onLogin(users[0])} style={{background:"none",border:"1px dashed #e2e8f0",color:"#64748b",fontSize:11,cursor:"pointer",padding:"4px 10px",borderRadius:6}} onMouseOver={e=>e.currentTarget.style.color="#94a3b8"} onMouseOut={e=>e.currentTarget.style.color="#64748b"}>Connexion test</button>
              </div>
            </div>
          )}
        </div>

        <div style={{marginTop:20,fontSize:10,color:"#475569"}}>PMH by IA — v1.0</div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MAIN APP
   ═══════════════════════════════════════════════════ */
const EMPTY = {id:"",client:"",contacts:[],logiciel:"",version:"",categorie:"",typeDossier:"",origine:"Téléphone",titre:"",demandes:"",reponses:"",commentaires:[],piecesJointes:[],historique:[],dateOuverture:now(),dateCloture:"",statut:"Ouvert",priorite:"Normale",assignee:"",satisfaction:null};

export default function App(){
  const [clients,setClients]=useState(INIT_CLIENTS);
  const [logiciels,setLogiciels]=useState(INIT_LOGICIELS);
  const [statuts,setStatuts]=useState(INIT_STATUTS);
  const [users,setUsers]=useState(INIT_USERS);
  const [types,setTypes]=useState(INIT_TYPES);
  const [loggedUser,setLoggedUser]=useState(null);
  const [dossiers,setDossiers]=useState(()=>{
    const c1=INIT_CLIENTS[0],c2=INIT_CLIENTS[1],c3=INIT_CLIENTS[2],c4=INIT_CLIENTS[3],c5=INIT_CLIENTS[4],c6=INIT_CLIENTS[5];
    const mkD=(client,contacts,logiciel,version,categorie,titre,demandes,reponses,statut,priorite,assigneeIdx,dateOuv,dateClo,satisfaction,typeDossier="")=>({
      id:gid(),client:client.nom,contacts:contacts,logiciel,version,categorie,typeDossier,origine:"Téléphone",titre,demandes,reponses,
      commentaires:[],historique:[{date:dateOuv,champ:"Création",ancien:"",nouveau:"Dossier créé"}],
      dateOuverture:dateOuv,dateCloture:dateClo||"",statut,priorite,assignee:INIT_USERS[assigneeIdx]?.id||"",satisfaction
    });
    const cn=(cl,i)=>{const ct=cl.contacts[i];return ct?`${ct.prenom} ${ct.nom}`:null;};
    return [
      mkD(c1,[cn(c1,0)],"Comète","1.5.3","Planning","Erreur affichage planning hebdomadaire","Le planning hebdomadaire ne s'affiche plus correctement après la MAJ 1.5.3.","Correctif en cours de développement.","En cours","Haute",0,"2026-03-01T09:00:00","",null,"Incident technique"),
      mkD(c2,[cn(c2,0)],"Comète Web","1","Portail agent","Portail agent — page blanche après connexion","Les agents ne peuvent plus accéder au portail depuis ce matin.","","Ouvert","Critique",1,"2026-03-10T09:15:00","",null,"Incident technique"),
      mkD(c3,[cn(c3,0)],"Comète BI","juin 2025","Tableaux de bord","Tableau de bord CA — données erronées février","Le TDB du CA affiche des montants erronés pour février 2026.","Corrigé dans la version février 2026.","Clos","Normale",2,"2026-02-15T08:30:00","2026-03-02T16:00:00",4,"Demande fonctionnelle"),
      mkD(c1,[cn(c1,0),cn(c1,1)],"Comète Link","1.10.0","Synchronisation","Échec synchronisation pointages terrain","Les pointages des agents terrain ne remontent plus depuis 48h.","","En cours","Critique",3,"2026-03-11T07:45:00","",null,"Incident technique"),
      mkD(c4,[cn(c4,0)],"Comète","1.5.3","Contrats","Impossible de générer un avenant contrat","Le bouton 'Générer avenant' produit une erreur 500.","Problème identifié côté serveur, correctif déployé.","Clos","Haute",0,"2026-02-20T10:00:00","2026-02-28T14:30:00",5,"Incident technique"),
      mkD(c2,[cn(c2,0)],"Comète BI","février 2026","Requêtes","Requête export salariés — timeout","La requête d'export des salariés actifs dépasse le timeout de 30s.","","Ouvert","Haute",4,"2026-03-12T11:00:00","",null,"Demande fonctionnelle"),
      mkD(c1,[cn(c1,1)],"Comète","1.5.3","RH / Salariés","Fiche salarié — champ adresse tronqué","L'adresse du salarié est tronquée à 50 caractères au lieu de 200.","","Ouvert","Normale",5,"2026-03-12T14:30:00","",null,"Demande fonctionnelle"),
      mkD(c3,[cn(c3,0)],"Comète","1.5.2","Facturation","Facture en double après annulation","Quand on annule une facture, une facture en double est générée.","Bug confirmé. Patch 1.5.2b en préparation.","En cours","Critique",6,"2026-03-08T08:00:00","",null,"Incident technique"),
      mkD(c5,[],"Comète","1.5.2","Paramétrage","Paramétrage des sites — liste vide","La liste des sites n'affiche rien après import CSV.","","Ouvert","Normale",1,"2026-03-13T09:00:00","",null,"Installation"),
      mkD(c2,[cn(c2,0)],"Comète","1.5.3","Planning","Conflit de planification agents multi-sites","Les agents affectés à plusieurs sites apparaissent en conflit permanent.","","En attente client","Haute",0,"2026-03-07T16:00:00","",null,"Incident technique"),
      mkD(c4,[cn(c4,0)],"Comète Link","1.10.0","Pointages","Pointages GPS décalés de 2h","Les pointages remontent avec un décalage horaire de +2h.","Problème de timezone. Correctif v1.10.1 planifié.","En attente développement","Haute",3,"2026-03-09T10:30:00","",null,"Incident technique"),
      mkD(c1,[cn(c1,0)],"Comète","1.5.3","Droits & Habilitations","Droits superviseur non appliqués","Le profil superviseur n'a pas accès aux exports malgré les droits cochés.","","Ouvert","Normale",2,"2026-03-13T08:15:00","",null,"Demande fonctionnelle"),
      mkD(c6,[],"Comète","1.5.3","Autre","Demande de formation module Planning","Le client souhaite une formation sur le module Planning pour 5 utilisateurs.","","Ouvert","Normale",4,"2026-03-11T13:00:00","",null,"Demande d'évolution"),
      mkD(c2,[cn(c2,0)],"Comète Web","1","Portail client","Portail client — mot de passe non réinitialisé","Le lien de réinitialisation du mot de passe ne fonctionne pas.","Lien corrigé, problème d'expiration du token.","Clos","Haute",5,"2026-02-10T09:00:00","2026-02-18T11:00:00",3,"Incident technique"),
      mkD(c3,[cn(c3,0)],"Comète","1.5.1","Planning","Planning mensuel — week-ends non grisés","Les jours de week-end ne sont plus grisés dans la vue mensuelle.","","En cours","Normale",6,"2026-03-06T11:30:00","",null,"Demande fonctionnelle"),
      mkD(c1,[cn(c1,0),cn(c1,1)],"Comète","1.5.3","Facturation","Erreur calcul TVA taux réduit","La TVA à 5.5% est calculée à 5% sur certaines lignes de facture.","","Ouvert","Critique",0,"2026-03-13T07:00:00","",null,"Incident technique"),
      mkD(c4,[cn(c4,0)],"Comète","1.5.3","RH / Salariés","Import DPAE échoue silencieusement","L'import DPAE ne remonte aucune erreur mais les données ne sont pas intégrées.","","En cours","Haute",1,"2026-03-10T15:00:00","",null,"Mise à jour"),
      mkD(c5,[],"Comète Web","1","Affichage / UI","Interface mobile — boutons superposés","Sur mobile, les boutons de validation se superposent sur petit écran.","","Ouvert","Normale",2,"2026-03-12T16:45:00","",null,"Demande fonctionnelle"),
      mkD(c2,[cn(c2,0)],"Comète","1.5.3","Contrats","Modèle de contrat — champs vides à l'impression","Les champs dynamiques du modèle restent vides à l'impression PDF.","","En attente correction","Haute",3,"2026-03-05T09:30:00","",null,"Demande d'évolution"),
      mkD(c1,[cn(c1,0)],"Comète Link","1.9.0","Notifications","Notifications push non reçues","Les notifications push ne sont plus reçues sur l'app mobile depuis la v1.9.0.","Problème de certificat APNs expiré. Renouvelé.","Clos","Critique",4,"2026-01-15T08:00:00","2026-01-22T17:00:00",5,"Incident technique"),
      mkD(c3,[cn(c3,0)],"Comète BI","juin 2025","Export données","Export Excel — colonnes décalées","Les colonnes de l'export Excel sont décalées d'une cellule vers la droite.","","Ouvert","Normale",5,"2026-03-11T10:00:00","",null,"Demande fonctionnelle"),
      mkD(c4,[cn(c4,0)],"Comète","1.5.3","Planning","Impossible d'affecter plus de 3 agents par créneau","La limite de 3 agents par créneau est appliquée même si le paramètre est à 10.","","En attente correction","Haute",6,"2026-03-09T14:00:00","",null,"Incident technique"),
      mkD(c1,[cn(c1,1)],"Comète","1.5.3","Paramétrage","Paramétrage qualifications — doublons","Des qualifications en double apparaissent après synchronisation.","","Ouvert","Normale",0,"2026-03-12T08:00:00","",null,"Mise à jour"),
      mkD(c2,[cn(c2,0)],"Comète Link","1.10.0","Synchronisation","Sync interrompue à 80%","La synchronisation s'arrête systématiquement à 80% avec erreur timeout.","","Ouvert","Haute",1,"2026-03-13T06:30:00","",null,"Incident technique"),
      mkD(c5,[],"Comète","1.5.2","Contrats","Clause contractuelle manquante après MAJ","La clause 'conditions particulières' a disparu des modèles après la MAJ.","","Ouvert","Haute",2,"2026-03-11T14:00:00","",null,"Mise à jour"),
      mkD(c3,[cn(c3,0)],"Comète","1.5.2","Facturation","Relance automatique non déclenchée","Les relances automatiques à J+30 ne se déclenchent plus.","Problème de cron job. Relancé manuellement.","En cours","Normale",3,"2026-03-04T09:00:00","",null,"Incident technique"),
      mkD(c1,[cn(c1,0)],"Comète Web","1","Portail agent","Portail agent — planning non affiché sur Firefox","Le planning ne s'affiche pas sur Firefox 124, OK sur Chrome.","","Ouvert","Normale",4,"2026-03-13T10:30:00","",null,"Demande fonctionnelle"),
      mkD(c4,[cn(c4,0)],"Comète","1.5.3","RH / Salariés","Calcul ancienneté incorrect","L'ancienneté affiche 0 an pour les salariés embauchés avant 2020.","","Ouvert","Haute",5,"2026-03-12T07:30:00","",null,"Demande fonctionnelle"),
      mkD(c6,[],"Comète","1.5.3","Facturation","Demande d'ajout d'un champ 'référence commande'","Le client souhaite un champ personnalisé sur les factures.","Développement planifié pour la v1.6.0.","En attente développement","Normale",6,"2026-03-08T13:00:00","",null,"Demande d'évolution"),
      mkD(c2,[cn(c2,0)],"Comète","1.5.3","Droits & Habilitations","Profil lecture seule peut modifier des fiches","Un utilisateur en lecture seule peut modifier les fiches salariés.","Faille confirmée, patch de sécurité urgent.","En cours","Critique",0,"2026-03-11T16:00:00","",null,"Incident technique"),
      mkD(c1,[cn(c1,0),cn(c1,1)],"Comète BI","février 2026","Tableaux de bord","TDB heures supplémentaires incorrect","Le tableau de bord des heures sup ne prend pas en compte les majorations.","","Ouvert","Normale",1,"2026-03-13T11:00:00","",null,"Demande fonctionnelle"),
      mkD(c3,[cn(c3,0)],"Comète","1.5.2","Planning","Drag & drop planning ne fonctionne plus","Le glisser-déposer sur le planning ne déplace plus les créneaux.","","Ouvert","Haute",2,"2026-03-12T09:00:00","",null,"Incident technique"),
      mkD(c5,[],"Comète","1.5.2","RH / Salariés","Photo salarié non sauvegardée","La photo uploadée n'est pas conservée après enregistrement.","","Ouvert","Normale",3,"2026-03-10T11:00:00","",null,"Installation"),
      mkD(c4,[cn(c4,0)],"Comète Link","1.10.0","Notifications","Doublon de notifications","Chaque événement génère 2 notifications identiques.","","Ouvert","Normale",4,"2026-03-13T08:00:00","",null,"Incident technique"),
      mkD(c1,[cn(c1,0)],"Comète","1.5.3","Autre","Migration données v1.5.2 vers v1.5.3","Assistance pour la migration de la base de données client.","Migration réalisée avec succès le 25/02.","Clos","Normale",5,"2026-02-22T09:00:00","2026-02-25T18:00:00",4,"Mise à jour"),
      mkD(c2,[cn(c2,0)],"Comète Web","1","Affichage / UI","Logo client non affiché sur le portail","Le logo personnalisé du client n'apparaît plus sur le portail.","","En cours","Normale",6,"2026-03-07T14:00:00","",null,"Demande fonctionnelle"),
      mkD(c3,[cn(c3,0)],"Comète","1.5.2","Droits & Habilitations","Réinitialisation mot de passe admin impossible","Le bouton réinitialisation du mot de passe admin ne fonctionne pas.","","Ouvert","Critique",0,"2026-03-13T07:30:00","",null,"Incident technique"),
      mkD(c4,[cn(c4,0)],"Comète","1.5.3","Contrats","Impression contrat — saut de page mal positionné","Le saut de page coupe le tableau des horaires en deux.","","Ouvert","Normale",1,"2026-03-11T15:30:00","",null,"Demande fonctionnelle"),
      mkD(c1,[cn(c1,1)],"Comète Link","1.10.0","Pointages","Pointage refusé — badge non reconnu","Certains badges NFC ne sont plus reconnus par les bornes.","","En attente client","Haute",2,"2026-03-09T07:00:00","",null,"Incident technique"),
      mkD(c2,[cn(c2,0)],"Comète","1.5.3","Planning","Impression planning — entêtes manquants","Les entêtes de colonnes manquent sur l'impression du planning.","","Ouvert","Normale",3,"2026-03-12T13:00:00","",null,"Demande fonctionnelle"),
      mkD(c1,[cn(c1,0),cn(c1,1)],"Comète","1.5.2","Facturation","Écart de centimes sur les factures multi-sites","Un écart de 0.01€ apparaît de manière aléatoire sur les factures regroupant plusieurs sites. Le problème a été signalé en août 2025 et persiste malgré plusieurs tentatives de correction.","","En attente développement","Haute",0,"2025-08-18T09:30:00","",null,"Incident technique"),
    ];
  });

  const [view,setView]=useState("dashboard");
  const [showGreeting,setShowGreeting]=useState(true);
  const [adminTab,setAdminTab]=useState("clients");
  const [calMonth,setCalMonth]=useState(()=>{const n=new Date();return{year:n.getFullYear(),month:n.getMonth()};});
  const [current,setCurrent]=useState(null);
  const [form,setForm]=useState({...EMPTY});
  const [search,setSearch]=useState("");
  const [filterStatuts,setFilterStatuts]=useState([]);
  const [filterPrios,setFilterPrios]=useState([]);
  const [filterClients,setFilterClients]=useState([]);
  const [filterAssignees,setFilterAssignees]=useState([]);
  const [filterLogiciels,setFilterLogiciels]=useState([]);
  const [filterTypes,setFilterTypes]=useState([]);
  const [filterDateFrom,setFilterDateFrom]=useState("");
  const [filterDateTo,setFilterDateTo]=useState("");
  const [activeFilterId,setActiveFilterId]=useState(null);
  const [toast,setToast]=useState(null);
  const [theme,setTheme]=useState(()=>loggedUser?.prefs?.theme||"light");
  const [sortCol,setSortCol]=useState("dateOuverture");
  const [sortDir,setSortDir]=useState("desc");
  const [cardFilter,setCardFilter]=useState(""); // ""|"total"|"ouverts"|"critiques"|"clos"
  const [formTab,setFormTab]=useState("commentaires");
  const [validationErrors,setValidationErrors]=useState([]);
  const [listMode,setListMode]=useState("compact"); // "compact"|"detailed"
  const [showClos,setShowClos]=useState(false);const [navOpen,setNavOpen]=useState(false);const [filtersOpen,setFiltersOpen]=useState(false);const [userMenuOpen,setUserMenuOpen]=useState(false);const [prefsOpen,setPrefsOpen]=useState(false);const [closeModal,setCloseModal]=useState(null);
  const [notifications,setNotifications]=useState(()=>[
    {id:gid(),date:"2026-03-13T09:15:00",read:false,text:"Patricia LACOSTE vous a assigné le dossier \"Erreur affichage planning hebdomadaire\"",dossierId:null},
    {id:gid(),date:"2026-03-12T16:30:00",read:false,text:"Axel CREMONT vous a assigné le dossier \"Droits superviseur non appliqués\"",dossierId:null},
    {id:gid(),date:"2026-03-11T11:00:00",read:true,text:"Vincent GUERIN vous a assigné le dossier \"Erreur calcul TVA taux réduit\"",dossierId:null},
  ]);
  const [notifOpen,setNotifOpen]=useState(false);
  const unreadCount=notifications.filter(n=>!n.read).length;
  const editorRef=useRef(null);
  const [emailBodyHtml,setEmailBodyHtml]=useState("");

  const isDark=theme==="dark";
  const [isMobile,setIsMobile]=useState(()=>typeof window!=="undefined"&&window.innerWidth<768);
  useEffect(()=>{
    const h=()=>setIsMobile(window.innerWidth<768);
    window.addEventListener("resize",h);return()=>window.removeEventListener("resize",h);
  },[]);
  const showToast=useCallback(m=>{setToast(m);setTimeout(()=>setToast(null),2500);},[]);
  const userName=id=>{const uu=users.find(x=>x.id===id);return uu?`${uu.prenom} ${uu.nom}`:"";};

  // Auto-open dossier from URL hash (e.g. #dossier=ABC123)
  useEffect(()=>{
    const hash=window.location.hash;
    const m=hash.match(/dossier=([^&]+)/);
    if(m){
      const d=dossiers.find(x=>x.id===m[1]);
      if(d){
        setTimeout(()=>{
          const copy={...d,historique:d.historique||[]};
          setForm(copy);setSnapshot({...copy});setCurrent(d.id);setFormTab("commentaires");setNewContact(null);setShowContactInfo(false);setShowClientInfo(false);setView("form");
        },300);
      }
      window.location.hash="";
    }
  },[]);// eslint-disable-line
  const ALL_COLS=[{key:"dateOuverture",label:"Ouvert le"},{key:"id",label:"Réf."},{key:"titre",label:"Titre"},{key:"client",label:"Client"},{key:"assignee",label:"Assigné à"},{key:"logiciel",label:"Logiciel"},{key:"statut",label:"Statut"}];
  const [colOrder,setColOrder]=useState(()=>loggedUser?.prefs?.colOrder||ALL_COLS.map(c=>c.key));
  const [dragCol,setDragCol]=useState(null);

  const savePrefs=(patch)=>{
    if(!loggedUser)return;
    const newPrefs={...(loggedUser.prefs||{}),theme,...patch};
    setUsers(p=>p.map(u=>u.id===loggedUser.id?{...u,prefs:newPrefs}:u));
    setLoggedUser(prev=>({...prev,prefs:newPrefs}));
  };
  const handleColDrop=(targetKey)=>{
    if(!dragCol||dragCol===targetKey)return;
    const order=[...colOrder];
    const fromIdx=order.indexOf(dragCol),toIdx=order.indexOf(targetKey);
    order.splice(fromIdx,1);order.splice(toIdx,0,dragCol);
    setColOrder(order);
    savePrefs({colOrder:order});
    setDragCol(null);
  };
  const logout=()=>{setLoggedUser(null);setView("dashboard");setShowGreeting(true);setUserMenuOpen(false);};
  // Field labels for history
  const fieldLabel={client:"Client",contacts:"Contacts",logiciel:"Logiciel",version:"Version",categorie:"Catégorie",typeDossier:"Type",origine:"Origine",titre:"Titre",statut:"Statut",priorite:"Priorité",assignee:"Assigné à",dateOuverture:"Date d'ouverture",dateCloture:"Date de clôture"};
  const fieldDisplay=(k,v)=>{if(k==="contacts")return Array.isArray(v)?v.join(", ")||"—":v||"—";if(k==="assignee")return v?userName(v):"—";if(k==="dateOuverture"||k==="dateCloture")return v?fmtDT(v):"—";return v||"—";};

  const [newContact,setNewContact]=useState(null);
  const [showContactInfo,setShowContactInfo]=useState(false);
  const [showClientInfo,setShowClientInfo]=useState(false);
  const [snapshot,setSnapshot]=useState(null); // snapshot of dossier at edit open, for history diff

  const openNew=()=>{setForm({...EMPTY,id:gid(),dateOuverture:now(),assignee:loggedUser?.id||""});setCurrent(null);setSnapshot(null);setFormTab("commentaires");setNewContact(null);setShowContactInfo(false);setShowClientInfo(false);setView("form");};
  const openEdit=d=>{const copy={...d,historique:d.historique||[]};setForm(copy);setSnapshot({...copy});setCurrent(d.id);setFormTab("commentaires");setNewContact(null);setShowContactInfo(false);setShowClientInfo(false);setView("form");};

  // Auto-save wrapper: in edit mode, every form change writes directly to dossiers
  const updateForm=updater=>{
    setForm(prev=>{
      const next=typeof updater==="function"?updater(prev):{...prev,...updater};
      // Generate notification when assigning to someone else
      if(current&&next.assignee&&next.assignee!==prev.assignee&&next.assignee!==loggedUser?.id){
        const tgt=users.find(u=>u.id===next.assignee);
        if(tgt)setNotifications(ns=>[{id:gid(),date:new Date().toISOString(),read:true,text:`Vous avez assigné le dossier "${next.titre}" à ${tgt.prenom} ${tgt.nom}`,dossierId:current},...ns]);
      }
      // Notification when someone assigns TO current user (simulated: if assignee becomes loggedUser and was someone else)
      if(current&&next.assignee===loggedUser?.id&&prev.assignee&&prev.assignee!==loggedUser?.id){
        const src=users.find(u=>u.id===prev.assignee);
        setNotifications(ns=>[{id:gid(),date:new Date().toISOString(),read:false,text:`${src?`${src.prenom} ${src.nom}`:"Quelqu'un"} vous a assigné le dossier "${next.titre}"`,dossierId:current},...ns]);
      }
      if(current){setDossiers(p=>p.map(d=>d.id===current?{...next}:d));}
      return next;
    });
  };

  const updateContactInStore=(clientNom,ctId,updates)=>{setClients(p=>p.map(c=>c.nom===clientNom?{...c,contacts:c.contacts.map(ct=>ct.id===ctId?{...ct,...updates}:ct)}:c));};
  const updateClientInStore=(clientNom,updates)=>{setClients(p=>p.map(c=>c.nom===clientNom?{...c,...updates}:c));};

  // Close edit form: compute history diffs from snapshot, then go to list
  const closeEditForm=()=>{
    if(current&&snapshot){
      const cur=dossiers.find(d=>d.id===current);
      if(cur){
        const tracked=["client","contacts","logiciel","version","categorie","typeDossier","origine","titre","statut","priorite","assignee","dateOuverture","dateCloture"];
        const newHist=[...(cur.historique||[])];
        tracked.forEach(k=>{if((snapshot[k]||"")!==(cur[k]||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:fieldLabel[k]||k,ancien:fieldDisplay(k,snapshot[k]),nouveau:fieldDisplay(k,cur[k])});});
        if((snapshot.demandes||"")!==(cur.demandes||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Demande",ancien:"(modifié)",nouveau:"(modifié)"});
        if((snapshot.reponses||"")!==(cur.reponses||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Réponse",ancien:"(modifié)",nouveau:"(modifié)"});
        if(newHist.length!==(cur.historique||[]).length){
          setDossiers(p=>p.map(d=>d.id===current?{...d,historique:newHist}:d));
        }
      }
    }
    setView("list");
  };

  // Create new dossier (still needs explicit save)
  const createDossier=()=>{
    const errs=[];
    if(!form.client)errs.push("client");
    if(!form.logiciel)errs.push("logiciel");
    if(!form.categorie)errs.push("categorie");
    if(!form.titre?.trim())errs.push("titre");
    if(!form.typeDossier)errs.push("typeDossier");
    if(!form.demandes?.trim())errs.push("demandes");
    if(errs.length>0){setValidationErrors(errs);setTimeout(()=>setValidationErrors([]),4000);return;}
    setValidationErrors([]);
    const hist=[{date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Création",ancien:"",nouveau:"Dossier créé"}];
    setDossiers(p=>[{...form,historique:hist},...p]);
    showToast("Dossier créé");
    setView("list");
  };

  const deleteDossier=id=>{setDossiers(p=>p.filter(d=>d.id!==id));setView("list");showToast("Dossier supprimé");};
  const closeDossier=id=>{
    // Log history before closing
    if(snapshot){
      const cur=dossiers.find(d=>d.id===id);
      if(cur){
        const tracked=["client","contacts","logiciel","version","categorie","typeDossier","origine","titre","statut","priorite","assignee","dateOuverture","dateCloture"];
        const newHist=[...(cur.historique||[])];
        tracked.forEach(k=>{if((snapshot[k]||"")!==(cur[k]||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:fieldLabel[k]||k,ancien:fieldDisplay(k,snapshot[k]),nouveau:fieldDisplay(k,cur[k])});});
        if((snapshot.demandes||"")!==(cur.demandes||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Demande",ancien:"(modifié)",nouveau:"(modifié)"});
        if((snapshot.reponses||"")!==(cur.reponses||""))newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Réponse",ancien:"(modifié)",nouveau:"(modifié)"});
        newHist.push({date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Statut",ancien:cur.statut,nouveau:"Clos"});
        setDossiers(p=>p.map(d=>d.id===id?{...d,statut:"Clos",dateCloture:now(),historique:newHist}:d));
      }
    }else{
      setDossiers(p=>p.map(d=>d.id===id?{...d,statut:"Clos",dateCloture:now(),historique:[...(d.historique||[]),{date:new Date().toISOString(),champ:"Statut",ancien:d.statut,nouveau:"Clos"}]}:d));
    }
    showToast("Dossier clos");setView("list");
  };

  const filtered=(()=>{
    let res=dossiers.filter(d=>{
      const q=search.toLowerCase();
      if(q&&!d.titre.toLowerCase().includes(q)&&!d.client.toLowerCase().includes(q)&&!d.id.toLowerCase().includes(q)&&!d.categorie.toLowerCase().includes(q))return false;
      if(filterStatuts.length>0&&!filterStatuts.includes(d.statut))return false;
      if(filterPrios.length>0&&!filterPrios.includes(d.priorite))return false;
      if(filterClients.length>0&&!filterClients.includes(d.client))return false;
      if(filterLogiciels.length>0&&!filterLogiciels.includes(d.logiciel))return false;
      if(filterTypes.length>0&&!filterTypes.includes(d.typeDossier))return false;
      if(filterAssignees.length>0&&!filterAssignees.includes(userName(d.assignee)))return false;
      const dDate=(d.dateOuverture||"").substring(0,10);
      const dDateClo=(d.dateCloture||"").substring(0,10);
      if(filterDateFrom||filterDateTo){
        const matchOuv=(!filterDateFrom||dDate>=filterDateFrom)&&(!filterDateTo||dDate<=filterDateTo);
        const matchClo=dDateClo&&(!filterDateFrom||dDateClo>=filterDateFrom)&&(!filterDateTo||dDateClo<=filterDateTo);
        if(!matchOuv&&!matchClo)return false;
      }
      // Card filters
      if(cardFilter==="ouverts"&&d.statut!=="Ouvert"&&d.statut!=="En cours")return false;
      if(cardFilter==="critiques"&&(d.priorite!=="Critique"||d.statut==="Clos"))return false;
      if(cardFilter==="importants"&&(d.priorite!=="Haute"||d.statut==="Clos"))return false;
      if(cardFilter==="nonAttribues"&&(d.assignee||d.statut==="Clos"))return false;
      if(cardFilter==="clos"&&d.statut!=="Clos")return false;
      // Hide closed by default unless showClos or cardFilter=clos
      if(!showClos&&cardFilter!=="clos"&&d.statut==="Clos")return false;
      return true;
    });
    // Sorting
    const col=sortCol;
    res.sort((a,b)=>{
      let va=a[col]||"",vb=b[col]||"";
      if(col==="assignee"){va=userName(va);vb=userName(vb);}
      if(typeof va==="string")va=va.toLowerCase();
      if(typeof vb==="string")vb=vb.toLowerCase();
      if(va<vb)return sortDir==="asc"?-1:1;
      if(va>vb)return sortDir==="asc"?1:-1;
      return 0;
    });
    return res;
  })();
  // Base filter (search, dropdown filters, dates — excludes cardFilter and showClos)
  const baseFilter=d=>{
    const q=search.toLowerCase();
    if(q&&!d.titre.toLowerCase().includes(q)&&!d.client.toLowerCase().includes(q)&&!d.id.toLowerCase().includes(q)&&!d.categorie.toLowerCase().includes(q))return false;
    if(filterStatuts.length>0&&!filterStatuts.includes(d.statut))return false;
    if(filterPrios.length>0&&!filterPrios.includes(d.priorite))return false;
    if(filterClients.length>0&&!filterClients.includes(d.client))return false;
      if(filterLogiciels.length>0&&!filterLogiciels.includes(d.logiciel))return false;
      if(filterTypes.length>0&&!filterTypes.includes(d.typeDossier))return false;
    if(filterAssignees.length>0&&!filterAssignees.includes(userName(d.assignee)))return false;
    const dDate=(d.dateOuverture||"").substring(0,10);
    const dDateClo=(d.dateCloture||"").substring(0,10);
    if(filterDateFrom||filterDateTo){
      const matchOuv=(!filterDateFrom||dDate>=filterDateFrom)&&(!filterDateTo||dDate<=filterDateTo);
      const matchClo=dDateClo&&(!filterDateFrom||dDateClo>=filterDateFrom)&&(!filterDateTo||dDateClo<=filterDateTo);
      if(!matchOuv&&!matchClo)return false;
    }
    return true;
  };
  const baseFiltered=dossiers.filter(baseFilter);

  // Card-specific datasets:
  // nonAttribué card: affected by cardFilter ouverts/importants/critiques but NOT by itself
  // ouverts card: affected by cardFilter nonAttribues/importants/critiques
  // importants card: affected by cardFilter nonAttribues/ouverts but NOT critiques
  // critiques card: affected by cardFilter nonAttribues/ouverts but NOT importants
  const applyCard=(list,excludeCard)=>{
    return list.filter(d=>{
      if(excludeCard!=="nonAttribues"&&cardFilter==="nonAttribues"&&(d.assignee||d.statut==="Clos"))return false;
      if(excludeCard!=="ouverts"&&cardFilter==="ouverts"&&d.statut!=="Ouvert"&&d.statut!=="En cours")return false;
      if(excludeCard!=="importants"&&excludeCard!=="critiques"&&cardFilter==="importants"&&(d.priorite!=="Haute"||d.statut==="Clos"))return false;
      if(excludeCard!=="critiques"&&excludeCard!=="importants"&&cardFilter==="critiques"&&(d.priorite!=="Critique"||d.statut==="Clos"))return false;
      // importants card: NOT affected by critiques filter
      if(excludeCard==="importants"&&cardFilter==="critiques"){}
      else if(excludeCard==="critiques"&&cardFilter==="importants"){}
      return true;
    });
  };
  const statsNonAttrib=applyCard(baseFiltered,"nonAttribues").filter(d=>!d.assignee&&d.statut!=="Clos").length;
  const statsOuverts=applyCard(baseFiltered,"ouverts").filter(d=>d.statut==="Ouvert"||d.statut==="En cours").length;
  const statsImportants=applyCard(baseFiltered,"importants").filter(d=>d.priorite==="Haute"&&d.statut!=="Clos").length;
  const statsCritiques=applyCard(baseFiltered,"critiques").filter(d=>d.priorite==="Critique"&&d.statut!=="Clos").length;

  // Charts: affected by cardFilter (ouverts/importants/critiques/nonAttribues) but NOT by each other's graph clicks
  // "par utilisateur" chart: affected by cards but NOT by "mes dossiers" statut click
  // "mes dossiers" chart: affected by cards but NOT by "par utilisateur" assignee click
  // We use filterAssignees for user chart clicks, filterStatuts for statut chart clicks
  // So chart "par utilisateur" uses base + cardFilter but ignores filterAssignees
  // And chart "mes dossiers" uses base + cardFilter but ignores filterStatuts triggered by itself
  const chartUserBase=dossiers.filter(d=>{
    // Apply dropdown filters EXCEPT filterAssignees (because that's the user chart's own filter)
    const q=search.toLowerCase();
    if(q&&!d.titre.toLowerCase().includes(q)&&!d.client.toLowerCase().includes(q)&&!d.id.toLowerCase().includes(q)&&!d.categorie.toLowerCase().includes(q))return false;
    if(filterStatuts.length>0&&!filterStatuts.includes(d.statut))return false;
    if(filterPrios.length>0&&!filterPrios.includes(d.priorite))return false;
    if(filterClients.length>0&&!filterClients.includes(d.client))return false;
      if(filterLogiciels.length>0&&!filterLogiciels.includes(d.logiciel))return false;
      if(filterTypes.length>0&&!filterTypes.includes(d.typeDossier))return false;
    const dDate=(d.dateOuverture||"").substring(0,10);
    const dDateClo=(d.dateCloture||"").substring(0,10);
    if(filterDateFrom||filterDateTo){const matchOuv=(!filterDateFrom||dDate>=filterDateFrom)&&(!filterDateTo||dDate<=filterDateTo);const matchClo=dDateClo&&(!filterDateFrom||dDateClo>=filterDateFrom)&&(!filterDateTo||dDateClo<=filterDateTo);if(!matchOuv&&!matchClo)return false;}
    if(cardFilter==="ouverts"&&d.statut!=="Ouvert"&&d.statut!=="En cours")return false;
    if(cardFilter==="critiques"&&(d.priorite!=="Critique"||d.statut==="Clos"))return false;
    if(cardFilter==="importants"&&(d.priorite!=="Haute"||d.statut==="Clos"))return false;
    if(cardFilter==="nonAttribues"&&(d.assignee||d.statut==="Clos"))return false;
    return true;
  });
  const chartStatutBase=dossiers.filter(d=>{
    // Apply dropdown filters EXCEPT filterStatuts (because that's the statut chart's own filter)
    const q=search.toLowerCase();
    if(q&&!d.titre.toLowerCase().includes(q)&&!d.client.toLowerCase().includes(q)&&!d.id.toLowerCase().includes(q)&&!d.categorie.toLowerCase().includes(q))return false;
    if(filterPrios.length>0&&!filterPrios.includes(d.priorite))return false;
    if(filterClients.length>0&&!filterClients.includes(d.client))return false;
      if(filterLogiciels.length>0&&!filterLogiciels.includes(d.logiciel))return false;
      if(filterTypes.length>0&&!filterTypes.includes(d.typeDossier))return false;
    if(filterAssignees.length>0&&!filterAssignees.includes(userName(d.assignee)))return false;
    const dDate=(d.dateOuverture||"").substring(0,10);
    const dDateClo=(d.dateCloture||"").substring(0,10);
    if(filterDateFrom||filterDateTo){const matchOuv=(!filterDateFrom||dDate>=filterDateFrom)&&(!filterDateTo||dDate<=filterDateTo);const matchClo=dDateClo&&(!filterDateFrom||dDateClo>=filterDateFrom)&&(!filterDateTo||dDateClo<=filterDateTo);if(!matchOuv&&!matchClo)return false;}
    if(cardFilter==="ouverts"&&d.statut!=="Ouvert"&&d.statut!=="En cours")return false;
    if(cardFilter==="critiques"&&(d.priorite!=="Critique"||d.statut==="Clos"))return false;
    if(cardFilter==="importants"&&(d.priorite!=="Haute"||d.statut==="Clos"))return false;
    if(cardFilter==="nonAttribues"&&(d.assignee||d.statut==="Clos"))return false;
    return true;
  });

  const fmtContactName=(c)=>{const p=(c.prenom||"").charAt(0).toUpperCase()+(c.prenom||"").slice(1).toLowerCase();const n=(c.nom||"").toUpperCase();return `${p} ${n}`;};
  const fmtContactLabel=(c)=>{const name=fmtContactName(c);return c.fonction?`${name} (${c.fonction})`:name;};
  const formClientObj=clients.find(c=>c.nom===form.client);
  const formContactOpts=formClientObj?formClientObj.contacts.filter(c=>!c.archived).map(c=>({value:fmtContactName(c),label:fmtContactLabel(c)})):[];
  const activeClients=clients.filter(c=>!c.archived);
  const sortedStatuts=[...statuts].sort((a,b)=>a.ordre-b.ordre);
  const toggleSort=col=>{if(sortCol===col)setSortDir(d=>d==="asc"?"desc":"asc");else{setSortCol(col);setSortDir("asc");}};
  const SortTh=({col,label})=><th onClick={()=>toggleSort(col)} style={{padding:"10px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:sortCol===col?"var(--c-accent)":"var(--c-muted)",whiteSpace:"nowrap",cursor:"pointer",userSelect:"none"}}>{label} {sortCol===col?(sortDir==="asc"?"▲":"▼"):""}</th>;

  const vars=isDark?{
    "--c-bg":"#0e1117","--c-card":"#161b22","--c-border":"#21262d","--c-text":"#e6edf3",
    "--c-muted":"#7d8590","--c-label":"#8b949e","--c-accent":"#1f6feb","--c-accent-hover":"#388bfd",
    "--c-input":"#0d1117","--c-comment-bg":"#1c2128","--c-row-hover":"#1c2128",
    "--c-header-bg":"linear-gradient(135deg,#0f172a 0%,#0c1222 50%,#111827 100%)","--c-sidebar":"#0d1117",
  }:{
    "--c-bg":"#f4f5f7","--c-card":"#ffffff","--c-border":"#d8dce2","--c-text":"#1f2328",
    "--c-muted":"#656d76","--c-label":"#656d76","--c-accent":"#1f6feb","--c-accent-hover":"#0d5bd9",
    "--c-input":"#ffffff","--c-comment-bg":"#f0f2f5","--c-row-hover":"#f0f4fa",
    "--c-header-bg":"linear-gradient(135deg,#ffffff 0%,#f8f9fb 50%,#f0f2f5 100%)","--c-sidebar":"#ffffff",
  };

  const adminMenuItems=[
    {key:"clients",label:"Clients",icon:<Users size={15}/>},
    {key:"contacts",label:"Contacts",icon:<UserIc size={15}/>},
    {key:"logiciels",label:"Logiciels & Catégories",icon:<BuildIc size={15}/>},
    {key:"statuts",label:"Statuts / Workflow",icon:<GitIc size={15}/>},
    {key:"types",label:"Types de dossier",icon:<Ic size={15} d={<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></>}/>},
    {key:"utilisateurs",label:"Utilisateurs",icon:<UserIc size={15}/>},
  ];

  // Login gate
  if(!loggedUser) return <LoginPage users={users} onLogin={u=>setLoggedUser(u)}/>;

  return (
    <div style={{...vars,fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif",background:"var(--c-bg)",color:"var(--c-text)",minHeight:"100vh",fontSize:13}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');*,*::before,*::after{box-sizing:border-box;}body{margin:0;-webkit-text-size-adjust:100%;}input::placeholder{color:var(--c-muted);opacity:.6;}input:focus,textarea:focus{outline:none;border-color:var(--c-accent)!important;box-shadow:0 0 0 2px #1f6feb22;}input,textarea,select,button{font-family:inherit;}@media(max-width:767px){.pmh-hide-mobile{display:none!important;}.pmh-stat-cards{grid-template-columns:1fr 1fr!important;}.pmh-form-grid{grid-template-columns:1fr!important;}.pmh-admin-sidebar{display:none!important;}table{font-size:12px;}}`}</style>
      {toast&&<div style={{position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",zIndex:999,padding:"10px 24px",borderRadius:8,background:"#22c55e",color:"#fff",fontWeight:600,fontSize:13,boxShadow:"0 8px 32px #00000066",animation:"fadeInUp .25s ease"}}>{toast}</div>}

      {/* Header */}
      <header style={{background:"var(--c-header-bg)",borderBottom:"1px solid var(--c-border)",padding:isMobile?"0 12px":"0 24px",display:"flex",alignItems:"center",justifyContent:"space-between",height:52,position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <button onClick={()=>setNavOpen(v=>!v)} style={{display:"flex",alignItems:"center",justifyContent:"center",width:32,height:32,borderRadius:7,background:"transparent",border:"none",cursor:"pointer",color:"var(--c-text)"}} title="Menu"><MenuIc size={18}/></button>
          <span style={{fontWeight:900,fontSize:22,letterSpacing:"-1px",color:"#f97316",cursor:"pointer"}} onClick={()=>{setView("dashboard");setShowGreeting(false);setNavOpen(false);}}>PMH</span>
          <span style={{fontSize:11,color:"var(--c-muted)",fontWeight:600}}>by IA</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {(view==="admin"||view==="calendar")&&<Btn onClick={()=>{setView("list");setNavOpen(false);}} variant="ghost"><Back size={14}/> Retour</Btn>}
          {/* Notifications bell */}
          <div style={{position:"relative"}}>
            <button onClick={()=>{setNotifOpen(v=>!v);setUserMenuOpen(false);}} style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center",width:34,height:34,borderRadius:"50%",border:"1px solid var(--c-border)",background:"var(--c-input)",cursor:"pointer",color:"var(--c-muted)"}}>
              <Ic size={17} d={<><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></>}/>
              {unreadCount>0&&<div style={{position:"absolute",top:-2,right:-2,minWidth:16,height:16,borderRadius:8,background:"#ef4444",color:"#fff",fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px",border:"2px solid var(--c-header-bg)"}}>{unreadCount}</div>}
            </button>
            {notifOpen&&<>
              <div onClick={()=>setNotifOpen(false)} style={{position:"fixed",inset:0,zIndex:90}}/>
              <div style={{position:"absolute",top:"110%",right:0,zIndex:91,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:10,boxShadow:"0 8px 32px #00000022",width:isMobile?280:340,maxHeight:400,display:"flex",flexDirection:"column",overflow:"hidden"}}>
                <div style={{padding:"10px 14px",borderBottom:"1px solid var(--c-border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontWeight:700,fontSize:13,color:"var(--c-text)"}}>Notifications</span>
                  {unreadCount>0&&<button onClick={()=>setNotifications(ns=>ns.map(n=>({...n,read:true})))} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-accent)",fontSize:10,fontWeight:600}}>Tout marquer comme lu</button>}
                </div>
                <div style={{overflowY:"auto",flex:1}}>
                  {notifications.length===0&&<div style={{padding:20,textAlign:"center",color:"var(--c-muted)",fontSize:12,fontStyle:"italic"}}>Aucune notification</div>}
                  {notifications.map(n=>(
                    <div key={n.id} onClick={()=>{
                      setNotifications(ns=>ns.map(x=>x.id===n.id?{...x,read:true}:x));
                      if(n.dossierId){const d=dossiers.find(x=>x.id===n.dossierId);if(d){openEdit(d);setNotifOpen(false);}}
                      else{/* try match by title in text */const m=n.text.match(/"([^"]+)"/);if(m){const d=dossiers.find(x=>x.titre===m[1]);if(d){openEdit(d);setNotifOpen(false);}}}
                    }} style={{padding:"10px 14px",borderBottom:"1px solid var(--c-border)",cursor:"pointer",background:n.read?"transparent":(isDark?"#1e3a5f22":"#dbeafe44")}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background=n.read?"transparent":(isDark?"#1e3a5f22":"#dbeafe44")}>
                      <div style={{display:"flex",gap:8,alignItems:"flex-start"}}>
                        {!n.read&&<div style={{width:7,height:7,borderRadius:"50%",background:"var(--c-accent)",flexShrink:0,marginTop:4}}/>}
                        <div style={{flex:1}}>
                          <div style={{fontSize:12,color:"var(--c-text)",fontWeight:n.read?400:600,lineHeight:1.4}}>{n.text}</div>
                          <div style={{fontSize:10,color:"var(--c-muted)",marginTop:3}}>{fmtDT(n.date)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>}
          </div>
          {/* User avatar menu */}
          <div style={{position:"relative"}}>
            <div onClick={()=>setUserMenuOpen(v=>!v)} style={{cursor:"pointer"}}><Avatar user={loggedUser} size={32}/></div>
            {userMenuOpen&&<>
              <div onClick={()=>setUserMenuOpen(false)} style={{position:"fixed",inset:0,zIndex:90}}/>
              <div style={{position:"absolute",top:"110%",right:0,zIndex:91,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:10,boxShadow:"0 8px 32px #00000022",minWidth:200,overflow:"hidden"}}>
                <div style={{padding:"12px 16px",borderBottom:"1px solid var(--c-border)"}}>
                  <div style={{fontWeight:700,fontSize:13,color:"var(--c-text)"}}>{loggedUser.prenom} {loggedUser.nom}</div>
                  <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>{loggedUser.email}</div>
                </div>
                <button onClick={()=>{setPrefsOpen(true);setUserMenuOpen(false);}} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"10px 16px",background:"transparent",border:"none",color:"var(--c-text)",fontSize:12,cursor:"pointer",textAlign:"left"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                  <Gear size={14}/> Mes préférences
                </button>
                <button onClick={logout} style={{display:"flex",alignItems:"center",gap:8,width:"100%",padding:"10px 16px",background:"transparent",border:"none",color:"#ef4444",fontSize:12,cursor:"pointer",textAlign:"left",borderTop:"1px solid var(--c-border)"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                  <Back size={14}/> Se déconnecter
                </button>
              </div>
            </>}
          </div>
        </div>
      </header>

      {/* Preferences modal */}
      {prefsOpen&&<>
        <div onClick={()=>setPrefsOpen(false)} style={{position:"fixed",inset:0,background:"#00000044",zIndex:200}}/>
        <div style={{position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",zIndex:201,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:12,padding:24,minWidth:0,maxWidth:400,width:"calc(100vw - 32px)",boxShadow:"0 16px 48px #00000044"}}>
          <div style={{fontWeight:700,fontSize:16,marginBottom:16,color:"var(--c-text)"}}>Mes préférences</div>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {/* Avatar upload */}
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <Avatar user={loggedUser} size={48}/>
              <div>
                <div style={{fontSize:12,fontWeight:600,color:"var(--c-text)",marginBottom:4}}>{loggedUser.prenom} {loggedUser.nom}</div>
                <label style={{cursor:"pointer"}}>
                  <input type="file" accept="image/*" style={{display:"none"}} onChange={e=>{
                    const file=e.target.files[0];if(!file)return;
                    const reader=new FileReader();
                    reader.onload=ev=>{
                      const avatar=ev.target.result;
                      setUsers(p=>p.map(u=>u.id===loggedUser.id?{...u,avatar}:u));
                      setLoggedUser(p=>({...p,avatar}));
                    };
                    reader.readAsDataURL(file);
                    e.target.value="";
                  }}/>
                  <span style={{fontSize:11,color:"var(--c-accent)",fontWeight:600,textDecoration:"underline",cursor:"pointer"}}>Changer l'avatar</span>
                </label>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontSize:13,color:"var(--c-text)"}}>Mode d'affichage</span>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:11,color:"var(--c-muted)"}}>{isDark?"Nuit":"Jour"}</span>
                <div onClick={()=>{const t=isDark?"light":"dark";setTheme(t);savePrefs({theme:t});}} style={{width:38,height:20,borderRadius:10,background:isDark?"var(--c-accent)":"var(--c-border)",position:"relative",cursor:"pointer",transition:"background .2s"}}>
                  <div style={{width:16,height:16,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:isDark?20:2,transition:"left .2s",boxShadow:"0 1px 3px #00000033"}}/>
                </div>
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <span style={{fontSize:13,color:"var(--c-text)"}}>Vue liste par défaut</span>
              <div style={{display:"flex",gap:4,background:"var(--c-comment-bg)",borderRadius:6,padding:2}}>
                <button onClick={()=>setListMode("compact")} style={{padding:"4px 10px",borderRadius:4,border:"none",fontSize:11,fontWeight:listMode==="compact"?700:400,background:listMode==="compact"?"var(--c-accent)":"transparent",color:listMode==="compact"?"#fff":"var(--c-muted)",cursor:"pointer"}}>Compact</button>
                <button onClick={()=>setListMode("detailed")} style={{padding:"4px 10px",borderRadius:4,border:"none",fontSize:11,fontWeight:listMode==="detailed"?700:400,background:listMode==="detailed"?"var(--c-accent)":"transparent",color:listMode==="detailed"?"#fff":"var(--c-muted)",cursor:"pointer"}}>Détaillé</button>
              </div>
            </div>
            <div style={{fontSize:11,color:"var(--c-muted)",marginTop:4}}>L'ordre des colonnes se configure par glisser-déposer dans la liste des dossiers.</div>
          </div>
          <div style={{display:"flex",justifyContent:"flex-end",marginTop:18}}>
            <Btn onClick={()=>setPrefsOpen(false)} small>Fermer</Btn>
          </div>
        </div>
      </>}

      {/* Nav overlay */}
      {navOpen&&<div onClick={()=>setNavOpen(false)} style={{position:"fixed",inset:0,background:"#00000044",zIndex:60}}/>}

      {/* Nav sidebar */}
      <nav style={{position:"fixed",top:0,left:0,bottom:0,width:240,background:"var(--c-sidebar)",borderRight:"1px solid var(--c-border)",zIndex:70,transform:navOpen?"translateX(0)":"translateX(-100%)",transition:"transform .25s ease",display:"flex",flexDirection:"column",padding:"16px 0"}}>
        <div style={{padding:"12px 20px 20px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={{fontWeight:900,fontSize:20,color:"#f97316"}}>PMH <span style={{fontSize:11,color:"var(--c-muted)",fontWeight:600}}>by IA</span></span>
          <button onClick={()=>setNavOpen(false)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><XI size={18}/></button>
        </div>
        <button onClick={()=>{setView("dashboard");setShowGreeting(false);setNavOpen(false);}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 20px",background:view==="dashboard"?(isDark?"#1c2128":"#e8ecf0"):"transparent",border:"none",color:view==="dashboard"?"var(--c-text)":"var(--c-muted)",fontSize:13,fontWeight:view==="dashboard"?600:500,cursor:"pointer",textAlign:"left",borderLeft:view==="dashboard"?"3px solid var(--c-accent)":"3px solid transparent"}} onMouseOver={e=>{if(view!=="dashboard")e.currentTarget.style.background=isDark?"#1c2128":"#eef1f5";}} onMouseOut={e=>{if(view!=="dashboard")e.currentTarget.style.background="transparent";}}>
          <Ic size={15} d={<><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></>}/> Dashboard
        </button>
        <button onClick={()=>{setView("list");setNavOpen(false);}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 20px",background:view==="list"||view==="form"?(isDark?"#1c2128":"#e8ecf0"):"transparent",border:"none",color:view==="list"||view==="form"?"var(--c-text)":"var(--c-muted)",fontSize:13,fontWeight:view==="list"||view==="form"?600:500,cursor:"pointer",textAlign:"left",borderLeft:view==="list"||view==="form"?"3px solid var(--c-accent)":"3px solid transparent"}} onMouseOver={e=>{if(view!=="list"&&view!=="form")e.currentTarget.style.background=isDark?"#1c2128":"#eef1f5";}} onMouseOut={e=>{if(view!=="list"&&view!=="form")e.currentTarget.style.background="transparent";}}>
          <Folder size={15}/> Dossiers
        </button>
        <button onClick={()=>{setView("calendar");setNavOpen(false);}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 20px",background:view==="calendar"?(isDark?"#1c2128":"#e8ecf0"):"transparent",border:"none",color:view==="calendar"?"var(--c-text)":"var(--c-muted)",fontSize:13,fontWeight:view==="calendar"?600:500,cursor:"pointer",textAlign:"left",borderLeft:view==="calendar"?"3px solid var(--c-accent)":"3px solid transparent"}} onMouseOver={e=>{if(view!=="calendar")e.currentTarget.style.background=isDark?"#1c2128":"#eef1f5";}} onMouseOut={e=>{if(view!=="calendar")e.currentTarget.style.background="transparent";}}>
          <Ic size={15} d={<><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}/> Calendrier
        </button>
        <button onClick={()=>{setView("admin");setAdminTab("clients");setNavOpen(false);}} style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 20px",background:view==="admin"?(isDark?"#1c2128":"#e8ecf0"):"transparent",border:"none",color:view==="admin"?"var(--c-text)":"var(--c-muted)",fontSize:13,fontWeight:view==="admin"?600:500,cursor:"pointer",textAlign:"left",borderLeft:view==="admin"?"3px solid var(--c-accent)":"3px solid transparent"}} onMouseOver={e=>{if(view!=="admin")e.currentTarget.style.background=isDark?"#1c2128":"#eef1f5";}} onMouseOut={e=>{if(view!=="admin")e.currentTarget.style.background="transparent";}}>
          <Gear size={15}/> Administration
        </button>
      </nav>

      <div style={{display:"flex",minHeight:"calc(100vh - 52px)"}}>
        {/* Admin sidebar */}
        {view==="admin"&&(
          <nav className="pmh-admin-sidebar" style={{width:220,flexShrink:0,background:"var(--c-sidebar)",borderRight:"1px solid var(--c-border)",padding:"16px 0"}}>
            <div style={{padding:"0 16px 12px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".6px",color:"var(--c-muted)"}}>Administration</div>
            {adminMenuItems.map(m=>(
              <button key={m.key} onClick={()=>setAdminTab(m.key)} style={{display:"flex",alignItems:"center",gap:9,width:"100%",padding:"9px 16px",background:adminTab===m.key?(isDark?"#1c2128":"#e8ecf0"):"transparent",border:"none",color:adminTab===m.key?"var(--c-text)":"var(--c-muted)",fontSize:13,fontWeight:adminTab===m.key?600:500,cursor:"pointer",textAlign:"left",borderLeft:adminTab===m.key?"3px solid var(--c-accent)":"3px solid transparent"}} onMouseOver={e=>{if(adminTab!==m.key)e.currentTarget.style.background=isDark?"#1c2128":"#eef1f5";}} onMouseOut={e=>{if(adminTab!==m.key)e.currentTarget.style.background="transparent";}}>
                {m.icon}{m.label}
              </button>
            ))}
          </nav>
        )}

        <main style={{flex:1,padding:isMobile?"16px 12px 64px":"24px 24px 64px",maxWidth:view==="admin"?undefined:1120,margin:view==="admin"?undefined:"0 auto",overflow:"auto"}}>

          {/* DASHBOARD */}
          {view==="dashboard"&&(()=>{
            const now2=new Date();
            const joursSemaine=["Dimanche","Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi"];
            const moisNoms=["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
            const dateStr=`${joursSemaine[now2.getDay()]} ${now2.getDate()} ${moisNoms[now2.getMonth()]} ${now2.getFullYear()}`;
            // Fête du jour + phrase fun
            const dayKey=`${now2.getMonth()+1}-${now2.getDate()}`;
            const fetes={"1-1":"Marie","1-6":"Melchior","1-17":"Roseline","2-14":"Valentin","3-1":"Aubin","3-8":"Jean de Dieu","3-14":"Mathilde","3-17":"Patrick","3-19":"Joseph","3-20":"Herbert","4-1":"Hugues","4-15":"Paterne","5-1":"Jérémie","5-8":"Désiré","6-21":"Rodolphe","6-24":"Jean-Baptiste","7-4":"Florent","7-14":"Camille","8-15":"Marie","9-1":"Gilles","10-4":"François","10-31":"Quentin","11-1":"Toussaint","11-11":"Martin","12-6":"Nicolas","12-24":"Adèle","12-25":"Noël","12-31":"Sylvestre"};
            const fete=fetes[dayKey]||["Irène","Oscar","Adrien","Isidore","Judith","Marcellin","Brieuc","Julie","Gauthier","Fulbert","Stanislas","Jules","Ida","Maxime","Olympe","Benoît","Anicet","Parfait","Emma","Odette","Anselme","Alexandre","Georges","Fidèle","Marc","Alida","Zita","Valérie","Catherine","Robert"][Math.min(now2.getDate()-1,29)];
            const phrases=[
              {m:12,d:25,t:"Joyeux Noël ! 🎄",},{m:12,d:24,t:"C'est le réveillon ce soir ! 🎅",},{m:12,d:31,t:"Bonne Saint-Sylvestre ! 🎆",},{m:1,d:1,t:"Bonne année ! 🥂",},
              {m:2,d:14,t:"C'est la Saint-Valentin ! 💕",},{m:5,d:1,t:"Bonne fête du travail ! 🌷",},{m:7,d:14,t:"Bonne fête nationale ! 🇫🇷",},
              {m:3,d:20,t:"C'est le printemps ! 🌸",},{m:6,d:21,t:"C'est l'été, profitez du soleil ! ☀️",},{m:9,d:22,t:"L'automne est là ! 🍂",},{m:12,d:21,t:"C'est l'hiver ! ❄️",},
              {m:10,d:31,t:"Happy Halloween ! 🎃",},{m:4,d:1,t:"Poisson d'avril ! 🐟",},
            ];
            const specialPhrase=phrases.find(p=>p.m===now2.getMonth()+1&&p.d===now2.getDate());
            const genericPhrases=[
              "Lundi, c'est reparti ! 💪","Mardi, on garde le rythme ! 🚀","Mercredi, la moitié de la semaine ! ⚡","Jeudi, bientôt le week-end ! 🎯",
              "Vendredi, dernière ligne droite ! 🏁","Samedi, un peu de repos ? 😴","Dimanche, rechargez les batteries ! 🔋",
              "Les tickets n'attendent pas ! 🎫","Le support, c'est notre super-pouvoir ! 🦸","Un dossier clos = un client heureux ! 😊",
              "Aujourd'hui est un bon jour pour clore des dossiers ! ✅","Le café est prêt, les tickets aussi ! ☕","Chaque bug résolu rend le monde meilleur ! 🌍",
            ];
            const dayOfYear=Math.floor((now2-new Date(now2.getFullYear(),0,0))/(1000*60*60*24));
            const funPhrase=specialPhrase?specialPhrase.t:genericPhrases[dayOfYear%genericPhrases.length];

            const myId=loggedUser?.id;
            const myOpen=dossiers.filter(d=>d.assignee===myId&&d.statut!=="Clos");
            const myOpenByStatut={};myOpen.forEach(d=>{myOpenByStatut[d.statut]=(myOpenByStatut[d.statut]||0)+1;});
            const myOpenByPrio={};myOpen.forEach(d=>{myOpenByPrio[d.priorite]=(myOpenByPrio[d.priorite]||0)+1;});
            const nonAssignes=dossiers.filter(d=>!d.assignee&&d.statut!=="Clos").length;
            const totalNonClos=dossiers.filter(d=>d.statut!=="Clos").length;
            const startOfWeek=new Date(now2);startOfWeek.setDate(now2.getDate()-now2.getDay()+1);startOfWeek.setHours(0,0,0,0);
            const startOfMonth=new Date(now2.getFullYear(),now2.getMonth(),1);
            const startOfYear=new Date(now2.getFullYear(),0,1);
            const myClosWeek=dossiers.filter(d=>d.assignee===myId&&d.statut==="Clos"&&d.dateCloture&&new Date(d.dateCloture)>=startOfWeek).length;
            const myClosMonth=dossiers.filter(d=>d.assignee===myId&&d.statut==="Clos"&&d.dateCloture&&new Date(d.dateCloture)>=startOfMonth).length;
            const myClosYear=dossiers.filter(d=>d.assignee===myId&&d.statut==="Clos"&&d.dateCloture&&new Date(d.dateCloture)>=startOfYear).length;
            const goList=(filters)=>{
              setFilterClients(filters.clients||[]);setFilterStatuts(filters.statuts||[]);setFilterPrios(filters.prios||[]);
              setFilterAssignees(filters.assignees||[`${loggedUser.prenom} ${loggedUser.nom}`]);setFilterLogiciels([]);setFilterTypes([]);
              setFilterDateFrom(filters.dateFrom||"");setFilterDateTo(filters.dateTo||"");
              setCardFilter(filters.cardFilter||"");setShowClos(!!filters.showClos);setFiltersOpen(true);setView("list");
            };
            const myUnread=notifications.filter(n=>!n.read);
            return(
              <div style={{maxWidth:900,margin:"0 auto"}}>
                {showGreeting&&<div style={{marginBottom:24}}>
                  <h1 style={{margin:0,fontSize:24,fontWeight:800,color:"var(--c-text)"}}>Bonjour {loggedUser.prenom} 👋</h1>
                  <p style={{margin:"4px 0 0",fontSize:13,color:"var(--c-muted)"}}>Nous sommes le {dateStr} — Bonne fête aux <strong>{fete}</strong> !</p>
                  <p style={{margin:"4px 0 0",fontSize:13,color:"var(--c-accent)",fontWeight:600}}>{funPhrase}</p>
                </div>}
                {!showGreeting&&<h2 style={{margin:"0 0 20px",fontSize:20,fontWeight:800}}>Dashboard</h2>}

                {/* Global stats row */}
                <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":"repeat(3,1fr)",gap:10,marginBottom:20}}>
                  <div onClick={()=>goList({assignees:[]})} style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",cursor:"pointer",transition:"box-shadow .15s"}} onMouseOver={e=>e.currentTarget.style.boxShadow="0 0 12px #3b82f633"} onMouseOut={e=>e.currentTarget.style.boxShadow="none"}>
                    <div style={{fontSize:24,fontWeight:800,color:"#3b82f6"}}>{totalNonClos}</div>
                    <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>Dossiers non clos (total)</div>
                  </div>
                  <div onClick={()=>{setFilterClients([]);setFilterStatuts([]);setFilterPrios([]);setFilterAssignees([]);setFilterLogiciels([]);setFilterTypes([]);setFilterDateFrom("");setFilterDateTo("");setCardFilter("nonAttribues");setShowClos(false);setFiltersOpen(false);setView("list");}} style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",cursor:"pointer",transition:"box-shadow .15s"}} onMouseOver={e=>e.currentTarget.style.boxShadow="0 0 12px #64748b33"} onMouseOut={e=>e.currentTarget.style.boxShadow="none"}>
                    <div style={{fontSize:24,fontWeight:800,color:"#64748b"}}>{nonAssignes}</div>
                    <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>Non assignés</div>
                  </div>
                  <div onClick={()=>goList({})} style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",cursor:"pointer",transition:"box-shadow .15s"}} onMouseOver={e=>e.currentTarget.style.boxShadow="0 0 12px #f59e0b33"} onMouseOut={e=>e.currentTarget.style.boxShadow="none"}>
                    <div style={{fontSize:24,fontWeight:800,color:"#f59e0b"}}>{myOpen.length}</div>
                    <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>Mes dossiers en cours</div>
                  </div>
                </div>

                {/* Mes dossiers par priorité */}
                <div style={{marginBottom:20}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".5px",marginBottom:10}}>Mes dossiers par priorité</div>
                  <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr 1fr":"repeat(3,1fr)",gap:10}}>
                    {[
                      {label:"Critiques",value:myOpenByPrio["Critique"]||0,color:"#ef4444",click:()=>goList({prios:["Critique"]})},
                      {label:"Haute priorité",value:myOpenByPrio["Haute"]||0,color:"#f59e0b",click:()=>goList({prios:["Haute"]})},
                      {label:"Normale",value:myOpenByPrio["Normale"]||0,color:"#3b82f6",click:()=>goList({prios:["Normale"]})},
                    ].map(c=>(
                      <div key={c.label} onClick={c.click} style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)",cursor:"pointer",transition:"box-shadow .15s"}} onMouseOver={e=>e.currentTarget.style.boxShadow=`0 0 12px ${c.color}33`} onMouseOut={e=>e.currentTarget.style.boxShadow="none"}>
                        <div style={{fontSize:24,fontWeight:800,color:c.color}}>{c.value}</div>
                        <div style={{fontSize:11,color:"var(--c-muted)",marginTop:2}}>{c.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Par statut + Clôturés + Notifications */}
                <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:12,marginBottom:20}}>
                  <Card>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".4px",marginBottom:10}}>Par statut</div>
                    <div style={{display:"flex",flexDirection:"column",gap:6}}>
                      {sortedStatuts.filter(s=>s.nom!=="Clos").map(s=>{const cnt=myOpenByStatut[s.nom]||0;const maxCnt=Math.max(...Object.values(myOpenByStatut),1);return(
                        <div key={s.nom} onClick={()=>goList({statuts:[s.nom]})} style={{display:"flex",alignItems:"center",gap:8,cursor:"pointer",padding:"4px 0"}} onMouseOver={e=>e.currentTarget.style.opacity=".8"} onMouseOut={e=>e.currentTarget.style.opacity="1"}>
                          <div style={{width:cnt>0?Math.max(20,cnt/maxCnt*100)+"%":"20px",height:22,borderRadius:4,background:sColor(s.nom),display:"flex",alignItems:"center",paddingLeft:6,transition:"width .3s"}}>
                            <span style={{fontSize:10,fontWeight:700,color:"#fff"}}>{cnt}</span>
                          </div>
                          <span style={{fontSize:10,color:"var(--c-text)",fontWeight:500,whiteSpace:"nowrap"}}>{s.nom}</span>
                        </div>
                      );})}
                    </div>
                  </Card>
                  <Card>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".4px",marginBottom:10}}>Mes clôtures</div>
                    <div style={{display:"flex",flexDirection:"column",gap:8}}>
                      {[
                        {label:"Cette semaine",value:myClosWeek,color:"#22c55e",click:()=>goList({showClos:true,statuts:["Clos"],dateFrom:startOfWeek.toISOString().substring(0,10)})},
                        {label:"Ce mois-ci",value:myClosMonth,color:"#14b8a6",click:()=>goList({showClos:true,statuts:["Clos"],dateFrom:startOfMonth.toISOString().substring(0,10)})},
                        {label:"Cette année",value:myClosYear,color:"#6366f1",click:()=>goList({showClos:true,statuts:["Clos"],dateFrom:startOfYear.toISOString().substring(0,10)})},
                      ].map(c=>(
                        <div key={c.label} onClick={c.click} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"8px 12px",borderRadius:6,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)",cursor:"pointer",transition:"box-shadow .15s"}} onMouseOver={e=>e.currentTarget.style.boxShadow=`0 0 8px ${c.color}33`} onMouseOut={e=>e.currentTarget.style.boxShadow="none"}>
                          <span style={{fontSize:11,color:"var(--c-text)",fontWeight:500}}>{c.label}</span>
                          <span style={{fontSize:18,fontWeight:800,color:c.color}}>{c.value}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                  <Card>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".4px",marginBottom:10}}>Notifications non lues ({myUnread.length})</div>
                    {myUnread.length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucune notification</p>}
                    <div style={{display:"flex",flexDirection:"column",gap:4,maxHeight:180,overflowY:"auto"}}>
                      {myUnread.slice(0,5).map(n=>(
                        <div key={n.id} onClick={()=>{
                          setNotifications(ns=>ns.map(x=>x.id===n.id?{...x,read:true}:x));
                          if(n.dossierId){const d=dossiers.find(x=>x.id===n.dossierId);if(d){openEdit(d);}}
                          else{const m2=n.text.match(/"([^"]+)"/);if(m2){const d=dossiers.find(x=>x.titre===m2[1]);if(d){openEdit(d);}}}
                        }} style={{padding:"6px 8px",borderRadius:5,background:isDark?"#1e3a5f22":"#dbeafe44",border:"1px solid var(--c-border)",cursor:"pointer",fontSize:11,color:"var(--c-text)",lineHeight:1.4}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background=isDark?"#1e3a5f22":"#dbeafe44"}>
                          {n.text.length>80?n.text.substring(0,80)+"…":n.text}
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                {/* Quick actions */}
                <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
                  <Btn onClick={()=>{setView("list");openNew();}}><Plus size={13}/> Nouveau dossier</Btn>
                  <Btn onClick={()=>setView("list")} variant="ghost"><Folder size={13}/> Voir tous les dossiers</Btn>
                  <Btn onClick={()=>setView("calendar")} variant="ghost"><Ic size={13} d={<><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>}/> Calendrier</Btn>
                </div>
              </div>
            );
          })()}

          {/* ADMIN */}
          {view==="admin"&&(
            <>
              {adminTab==="clients"&&<ClientsCRUD clients={clients} setClients={setClients} dossiers={dossiers} logiciels={logiciels}/>}
              {adminTab==="contacts"&&<ContactsCRUD clients={clients} setClients={setClients} dossiers={dossiers}/>}
              {adminTab==="logiciels"&&<LogicielsCRUD logiciels={logiciels} setLogiciels={setLogiciels} dossiers={dossiers}/>}
              {adminTab==="statuts"&&<StatutsCRUD statuts={statuts} setStatuts={setStatuts} dossiers={dossiers}/>}
              {adminTab==="utilisateurs"&&<UsersCRUD users={users} setUsers={setUsers} dossiers={dossiers}/>}
              {adminTab==="types"&&<SimpleCRUD title="Types de dossier" items={types} setItems={setTypes} fields={["nom"]} checkUsage={t=>dossiers.some(d=>d.typeDossier===t.nom)}/>}
            </>
          )}

          {/* SHARED: Cards, Charts, Toolbar for list & calendar */}
          {(view==="list"||view==="calendar")&&(
            <>
              <div className="pmh-stat-cards" style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":"1fr 1fr 1fr 1fr",gap:10,marginBottom:20}}>
                {[
                  {key:"nonAttribues",label:"Non attribués",value:statsNonAttrib,color:"#64748b",icon:<Ic size={isMobile?14:18} d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4-4v2M12 3a4 4 0 100 8 4 4 0 000-8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>},
                  {key:"ouverts",label:"Ouverts et en cours",value:statsOuverts,color:"#f59e0b",icon:<Msg size={isMobile?14:18}/>},
                  {key:"importants",label:"Importants",value:statsImportants,color:"#f59e0b",icon:<Ic size={isMobile?14:18} d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>},
                  {key:"critiques",label:"Critiques",value:statsCritiques,color:"#ef4444",icon:<Ic size={isMobile?14:18} d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>},
                ].map(c=>{
                  const active=cardFilter===c.key;
                  return(
                  <div key={c.key} onClick={()=>setCardFilter(f=>f===c.key?"":c.key)} style={{padding:isMobile?"10px 12px":"14px 18px",borderRadius:10,background:"var(--c-card)",border:active?`2px solid ${c.color}`:"1px solid var(--c-border)",display:"flex",alignItems:"center",gap:isMobile?8:14,cursor:"pointer",transition:"border .15s, box-shadow .15s",boxShadow:active?`0 0 12px ${c.color}33`:"none"}} onMouseOver={e=>e.currentTarget.style.filter="brightness(1.08)"} onMouseOut={e=>e.currentTarget.style.filter="none"}>
                    <div style={{width:isMobile?28:38,height:isMobile?28:38,borderRadius:8,background:c.color+"16",display:"flex",alignItems:"center",justifyContent:"center",color:c.color,flexShrink:0}}>{c.icon}</div>
                    <div><div style={{fontSize:isMobile?18:22,fontWeight:800,color:"var(--c-text)",lineHeight:1.1}}>{c.value}</div><div style={{fontSize:isMobile?10:11,color:"var(--c-muted)",fontWeight:500,marginTop:2}}>{c.label}</div></div>
                  </div>
                );})}
              </div>

              {/* Charts row */}
              {(()=>{
                const chartColors=["#3b82f6","#f59e0b","#ef4444","#22c55e","#a855f7","#ec4899","#14b8a6","#f97316","#6366f1","#84cc16"];
                const nonClos=chartUserBase.filter(d=>d.statut!=="Clos");
                const byUser=[];
                const unassigned=nonClos.filter(d=>!d.assignee).length;
                users.forEach(u=>{const count=nonClos.filter(d=>d.assignee===u.id).length;if(count>0)byUser.push({name:`${u.prenom} ${u.nom}`,prenom:u.prenom,count,id:u.id,color:chartColors[byUser.length%chartColors.length]});});
                if(unassigned>0)byUser.push({name:"Non attribué",prenom:"N/A",count:unassigned,id:"",color:"#94a3b8"});
                const byUserTotal=byUser.reduce((s,b)=>s+b.count,0)||1;
                const myNonClos=chartStatutBase.filter(d=>d.statut!=="Clos");
                const myDossiers=myNonClos.filter(d=>d.assignee===loggedUser?.id);
                const byStatut=[];
                sortedStatuts.filter(s=>s.nom!=="Clos").forEach(s=>{const count=myDossiers.filter(d=>d.statut===s.nom).length;byStatut.push({name:s.nom,count,color:sColor(s.nom)});});
                const byStatutTotal=byStatut.reduce((s,b)=>s+b.count,0)||1;
                const activeStatutFilter=filterStatuts.length===1?filterStatuts[0]:null;
                const clickUser=b=>{if(b.id===""){setCardFilter(f=>f==="nonAttribues"?"":"nonAttribues");setFilterAssignees([]);}else{const isA=filterAssignees.length===1&&filterAssignees[0]===b.name;if(isA)setFilterAssignees([]);else setFilterAssignees([b.name]);setCardFilter("");setFiltersOpen(true);}};
                const isUserActive=b=>b.id===""?cardFilter==="nonAttribues":(filterAssignees.length===1&&filterAssignees[0]===b.name);
                return(
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
                    {/* Bar: par utilisateur */}
                    <div style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)"}}>
                      <div style={{fontSize:10,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".4px",marginBottom:10}}>Dossiers en cours par utilisateur ({byUserTotal})</div>
                      {byUser.length>0?(
                        <div style={{display:"flex",gap:2,height:32,borderRadius:6,overflow:"hidden",marginBottom:8}}>
                          {byUser.map(b=>{const pct=b.count/byUserTotal*100;const active=isUserActive(b);return(
                            <div key={b.name} title={`${b.prenom}: ${b.count}`} onClick={()=>clickUser(b)} style={{width:pct+"%",background:b.color,minWidth:b.count>0?18:0,display:"flex",alignItems:"center",justifyContent:"center",transition:"width .3s,opacity .15s",cursor:"pointer",opacity:active?1:.7,outline:active?`2px solid ${b.color}`:undefined,outlineOffset:1}} onMouseOver={e=>e.currentTarget.style.opacity="1"} onMouseOut={e=>{if(!isUserActive(b))e.currentTarget.style.opacity=".7";}}>
                              <span style={{fontSize:9,fontWeight:700,color:"#fff"}}>{b.count}</span>
                            </div>
                          );})}
                        </div>
                      ):<div style={{height:32,borderRadius:6,background:"var(--c-comment-bg)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8}}><span style={{fontSize:11,color:"var(--c-muted)",fontStyle:"italic"}}>Aucun dossier</span></div>}
                      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                        {byUser.map(b=>{const active=isUserActive(b);return(
                          <div key={b.name} onClick={()=>clickUser(b)} style={{display:"flex",alignItems:"center",gap:4,cursor:"pointer"}}>
                            <div style={{width:7,height:7,borderRadius:2,background:b.color,flexShrink:0}}/>
                            <span style={{fontSize:10,color:active?b.color:"var(--c-muted)",fontWeight:active?700:400}}>{b.prenom} ({b.count})</span>
                          </div>
                        );})}
                      </div>
                    </div>
                    {/* Bar: mes dossiers */}
                    <div style={{padding:14,borderRadius:10,background:"var(--c-card)",border:"1px solid var(--c-border)"}}>
                      <div onClick={()=>{const myName=`${loggedUser.prenom} ${loggedUser.nom}`;const isActive=filterAssignees.length===1&&filterAssignees[0]===myName;if(isActive)setFilterAssignees([]);else{setFilterAssignees([myName]);setFiltersOpen(true);}}} style={{fontSize:10,fontWeight:700,color:filterAssignees.length===1&&filterAssignees[0]===`${loggedUser.prenom} ${loggedUser.nom}`?"var(--c-accent)":"var(--c-muted)",textTransform:"uppercase",letterSpacing:".4px",marginBottom:10,cursor:"pointer"}}>Mes dossiers en cours ({myDossiers.length})</div>
                      {byStatut.some(b=>b.count>0)?(
                        <div style={{display:"flex",gap:2,height:32,borderRadius:6,overflow:"hidden",marginBottom:8}}>
                          {byStatut.filter(b=>b.count>0).map(b=>{const pct=b.count/byStatutTotal*100;const isActive=activeStatutFilter===b.name;return(
                            <div key={b.name} title={`${b.name}: ${b.count}`} onClick={()=>{if(isActive){setFilterStatuts([]);setFilterAssignees([]);}else{setFilterStatuts([b.name]);setFilterAssignees([`${loggedUser.prenom} ${loggedUser.nom}`]);setFiltersOpen(true);}}} style={{width:pct+"%",background:b.color,minWidth:b.count>0?18:0,display:"flex",alignItems:"center",justifyContent:"center",transition:"width .3s,opacity .15s",cursor:"pointer",opacity:isActive?1:.7,outline:isActive?`2px solid ${b.color}`:undefined,outlineOffset:1}} onMouseOver={e=>e.currentTarget.style.opacity="1"} onMouseOut={e=>{if(activeStatutFilter!==b.name)e.currentTarget.style.opacity=".7";}}>
                              <span style={{fontSize:9,fontWeight:700,color:"#fff"}}>{b.count}</span>
                            </div>
                          );})}
                        </div>
                      ):<div style={{height:32,borderRadius:6,background:"var(--c-comment-bg)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8}}><span style={{fontSize:11,color:"var(--c-muted)",fontStyle:"italic"}}>Aucun dossier</span></div>}
                      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                        {byStatut.map(b=>{const isActive=activeStatutFilter===b.name;return(
                          <div key={b.name} onClick={b.count>0?()=>{if(isActive){setFilterStatuts([]);setFilterAssignees([]);}else{setFilterStatuts([b.name]);setFilterAssignees([`${loggedUser.prenom} ${loggedUser.nom}`]);setFiltersOpen(true);}}:undefined} style={{display:"flex",alignItems:"center",gap:4,cursor:b.count>0?"pointer":"default",opacity:b.count>0?1:.4}}>
                            <div style={{width:7,height:7,borderRadius:2,background:b.color,flexShrink:0}}/>
                            <span style={{fontSize:10,color:isActive?b.color:"var(--c-muted)",fontWeight:isActive?700:400}}>{b.name} ({b.count})</span>
                          </div>
                        );})}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Filter bar for calendar view */}
              {view==="calendar"&&(()=>{
                const hasFilters=filterClients.length>0||filterStatuts.length>0||filterPrios.length>0||filterAssignees.length>0||filterLogiciels.length>0||filterTypes.length>0||cardFilter;
                const resetAll=()=>{setFilterClients([]);setFilterStatuts([]);setFilterPrios([]);setFilterAssignees([]);setFilterLogiciels([]);setFilterTypes([]);setCardFilter("");};
                return <>
                <div style={{display:"flex",alignItems:"center",marginBottom:filtersOpen?0:10,gap:8,flexWrap:"wrap"}}>
                  {hasFilters&&!filtersOpen&&<button onClick={resetAll} style={{display:"flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:5,border:"1px solid #ef4444",background:"#ef444412",color:"#ef4444",fontSize:10,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}><XI size={10}/> Réinitialiser</button>}
                  <div style={{flex:1}}/>
                  <button onClick={()=>setFiltersOpen(v=>!v)} title="Filtres" style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center",width:30,height:30,borderRadius:6,border:filtersOpen?"1px solid var(--c-accent)":"1px solid var(--c-border)",background:filtersOpen?"var(--c-accent)":"var(--c-input)",color:filtersOpen?"#fff":"var(--c-muted)",cursor:"pointer",flexShrink:0,transition:"all .15s"}}>
                    <Ic size={14} d={<><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></>}/>
                    {hasFilters&&<div style={{position:"absolute",top:-3,right:-3,width:8,height:8,borderRadius:"50%",background:"#ef4444",border:"2px solid var(--c-card)"}}/>}
                  </button>
                </div>
                {filtersOpen&&(
                  <div style={{display:"flex",gap:8,marginBottom:10,marginTop:4,flexWrap:"wrap",alignItems:"flex-end"}}>
                    <MultiSel id="fc-clients" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterClients} onChange={setFilterClients} options={clients.map(c=>c.nom).sort()} placeholder="Tous clients" searchable/>
                    <MultiSel id="fc-statuts" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterStatuts} onChange={setFilterStatuts} options={sortedStatuts.map(s=>s.nom)} placeholder="Tous statuts"/>
                    <MultiSel id="fc-prios" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterPrios} onChange={setFilterPrios} options={PRIORITES} placeholder="Toutes priorités"/>
                    <MultiSel id="fc-assignees" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterAssignees} onChange={setFilterAssignees} options={users.map(u=>`${u.prenom} ${u.nom}`).sort()} placeholder="Tous assignés" searchable/>
                    <MultiSel id="fc-logiciels" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterLogiciels} onChange={setFilterLogiciels} options={logiciels.map(l=>l.nom).sort()} placeholder="Tous logiciels"/>
                    <MultiSel id="fc-types" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterTypes} onChange={setFilterTypes} options={types.filter(t=>!t.archived).map(t=>t.nom).sort()} placeholder="Tous types"/>
                    {hasFilters&&(
                      <button onClick={resetAll} style={{display:"flex",alignItems:"center",gap:4,padding:"5px 12px",borderRadius:6,border:"1px solid #ef4444",background:"#ef444412",color:"#ef4444",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}><XI size={12}/> Réinitialiser les filtres</button>
                    )}
                  </div>
                )}
                </>;
              })()}
            </>
          )}


          {/* CALENDAR GRID */}
          {view==="calendar"&&(()=>{
            const y=calMonth.year,mo=calMonth.month;
            const firstDay=new Date(y,mo,1);
            const lastDay=new Date(y,mo+1,0);
            const daysInMonth=lastDay.getDate();
            const startDow=(firstDay.getDay()+6)%7;
            const moNames=["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
            const prev=()=>setCalMonth(m=>m.month===0?{year:m.year-1,month:11}:{...m,month:m.month-1});
            const next=()=>setCalMonth(m=>m.month===11?{year:m.year+1,month:0}:{...m,month:m.month+1});
            const goToday=()=>{const n=new Date();setCalMonth({year:n.getFullYear(),month:n.getMonth()});};
            const cells=[];
            for(let i=0;i<startDow;i++)cells.push(null);
            for(let d=1;d<=daysInMonth;d++)cells.push(d);
            while(cells.length%7!==0)cells.push(null);
            const calBase=dossiers.filter(d=>{
              const q=search.toLowerCase();
              if(q&&!d.titre.toLowerCase().includes(q)&&!d.client.toLowerCase().includes(q)&&!d.id.toLowerCase().includes(q)&&!d.categorie.toLowerCase().includes(q))return false;
              if(filterStatuts.length>0&&!filterStatuts.includes(d.statut))return false;
              if(filterPrios.length>0&&!filterPrios.includes(d.priorite))return false;
              if(filterClients.length>0&&!filterClients.includes(d.client))return false;
              if(filterLogiciels.length>0&&!filterLogiciels.includes(d.logiciel))return false;
      if(filterTypes.length>0&&!filterTypes.includes(d.typeDossier))return false;
              if(filterAssignees.length>0&&!filterAssignees.includes(userName(d.assignee)))return false;
              if(cardFilter==="ouverts"&&d.statut!=="Ouvert"&&d.statut!=="En cours")return false;
              if(cardFilter==="critiques"&&(d.priorite!=="Critique"||d.statut==="Clos"))return false;
              if(cardFilter==="importants"&&(d.priorite!=="Haute"||d.statut==="Clos"))return false;
              if(cardFilter==="nonAttribues"&&(d.assignee||d.statut==="Clos"))return false;
              return true;
            });
            const countByDay=(day,type)=>{
              const ds=`${y}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
              if(type==="ouvert")return calBase.filter(d=>(d.dateOuverture||"").substring(0,10)===ds&&d.statut!=="Clos").length;
              if(type==="clos")return calBase.filter(d=>(d.dateCloture||"").substring(0,10)===ds).length;
              return 0;
            };
            const goList=(day,type)=>{
              const ds=`${y}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
              setFilterDateFrom(ds);setFilterDateTo(ds);
              if(type==="ouvert"){setShowClos(false);}
              else{setShowClos(true);setFilterStatuts(["Clos"]);}
              setView("list");setFiltersOpen(true);
            };
            const todayStr=new Date().toISOString().substring(0,10);
            return(
              <Card>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
                  <button onClick={prev} style={{background:"none",border:"1px solid var(--c-border)",borderRadius:6,cursor:"pointer",color:"var(--c-text)",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center"}}><Back size={14}/></button>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:18,fontWeight:800,color:"var(--c-text)"}}>{moNames[mo]} {y}</span>
                    <button onClick={goToday} style={{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-accent)",cursor:"pointer"}}>Aujourd'hui</button>
                  </div>
                  <button onClick={next} style={{background:"none",border:"1px solid var(--c-border)",borderRadius:6,cursor:"pointer",color:"var(--c-text)",width:32,height:32,display:"flex",alignItems:"center",justifyContent:"center",transform:"rotate(180deg)"}}><Back size={14}/></button>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:1,background:"var(--c-border)",borderRadius:8,overflow:"hidden"}}>
                  {["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"].map(d=>(
                    <div key={d} style={{padding:"8px 4px",textAlign:"center",fontSize:10,fontWeight:700,color:"var(--c-muted)",textTransform:"uppercase",letterSpacing:".5px",background:"var(--c-card)"}}>{d}</div>
                  ))}
                  {cells.map((day,i)=>{
                    if(!day)return <div key={i} style={{background:"var(--c-card)",minHeight:isMobile?50:80,padding:4,opacity:.3}}/>;
                    const ds=`${y}-${String(mo+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
                    const isToday=ds===todayStr;
                    const nOuv=countByDay(day,"ouvert");
                    const nClos=countByDay(day,"clos");
                    return(
                      <div key={i} style={{background:isToday?(isDark?"#1e3a5f":"#dbeafe"):"var(--c-card)",minHeight:isMobile?50:80,padding:isMobile?"4px 2px":"6px 8px",display:"flex",flexDirection:"column",position:"relative"}}>
                        <div style={{fontSize:isMobile?11:13,fontWeight:isToday?800:500,color:isToday?"var(--c-accent)":"var(--c-text)",marginBottom:4}}>{day}</div>
                        <div style={{display:"flex",flexDirection:"column",gap:2,flex:1}}>
                          {nOuv>0&&(
                            <div onClick={()=>goList(day,"ouvert")} style={{display:"flex",alignItems:"center",gap:3,padding:"2px 5px",borderRadius:3,background:"#3b82f616",cursor:"pointer",transition:"background .15s"}} onMouseOver={e=>e.currentTarget.style.background="#3b82f633"} onMouseOut={e=>e.currentTarget.style.background="#3b82f616"}>
                              <div style={{width:5,height:5,borderRadius:"50%",background:"#3b82f6",flexShrink:0}}/>
                              <span style={{fontSize:isMobile?9:10,fontWeight:600,color:"#3b82f6"}}>{nOuv} ouverture{nOuv>1?"s":""}</span>
                            </div>
                          )}
                          {nClos>0&&(
                            <div onClick={()=>goList(day,"clos")} style={{display:"flex",alignItems:"center",gap:3,padding:"2px 5px",borderRadius:3,background:"#22c55e16",cursor:"pointer",transition:"background .15s"}} onMouseOver={e=>e.currentTarget.style.background="#22c55e33"} onMouseOut={e=>e.currentTarget.style.background="#22c55e16"}>
                              <div style={{width:5,height:5,borderRadius:"50%",background:"#22c55e",flexShrink:0}}/>
                              <span style={{fontSize:isMobile?9:10,fontWeight:600,color:"#22c55e"}}>{nClos} fermeture{nClos>1?"s":""}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })()}

          {/* LIST */}
          {view==="list"&&(
            <>
              {(()=>{const hasFilters=filterClients.length>0||filterStatuts.length>0||filterPrios.length>0||filterAssignees.length>0||filterLogiciels.length>0||filterTypes.length>0||filterDateFrom||filterDateTo||cardFilter;
              const resetAll=()=>{setFilterClients([]);setFilterStatuts([]);setFilterPrios([]);setFilterAssignees([]);setFilterLogiciels([]);setFilterTypes([]);setFilterDateFrom("");setFilterDateTo("");setCardFilter("");};
              return <>
              <div style={{display:"flex",alignItems:"center",marginBottom:filtersOpen?0:10,gap:8,flexWrap:"wrap"}}>
                <Btn onClick={openNew} small><Plus size={13}/> {isMobile?"Nouveau":"Nouveau dossier"}</Btn>
                <div style={{fontSize:11,color:"var(--c-muted)"}}>{filtered.length} dossier{filtered.length>1?"s":""}</div>
                <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:11,color:"var(--c-muted)",userSelect:"none"}}>
                  <div onClick={()=>setShowClos(v=>!v)} style={{width:32,height:18,borderRadius:9,background:showClos?"#22c55e":"var(--c-border)",position:"relative",cursor:"pointer",transition:"background .2s",flexShrink:0}}>
                    <div style={{width:14,height:14,borderRadius:"50%",background:"#fff",position:"absolute",top:2,left:showClos?16:2,transition:"left .2s",boxShadow:"0 1px 3px #00000033"}}/>
                  </div>
                  {!isMobile&&"Inclure les clos"}
                </label>
                {hasFilters&&!filtersOpen&&<button onClick={resetAll} style={{display:"flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:5,border:"1px solid #ef4444",background:"#ef444412",color:"#ef4444",fontSize:10,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}><XI size={10}/> Réinitialiser</button>}
                <div style={{flex:1}}/>
                <div style={{position:"relative",minWidth:isMobile?100:180,maxWidth:280}}>
                  <Search size={13} style={{position:"absolute",left:8,top:"50%",transform:"translateY(-50%)",color:"var(--c-muted)"}}/>
                  <input placeholder="Rechercher…" value={search} onChange={e=>setSearch(e.target.value)} style={{width:"100%",padding:"6px 24px 6px 28px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
                  {search&&<button onClick={()=>setSearch("")} style={{position:"absolute",right:6,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:0,display:"flex",alignItems:"center",justifyContent:"center"}}><XI size={13}/></button>}
                </div>
                <button onClick={()=>setFiltersOpen(v=>!v)} title="Filtres" style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center",width:30,height:30,borderRadius:6,border:filtersOpen?"1px solid var(--c-accent)":"1px solid var(--c-border)",background:filtersOpen?"var(--c-accent)":"var(--c-input)",color:filtersOpen?"#fff":"var(--c-muted)",cursor:"pointer",flexShrink:0,transition:"all .15s"}}>
                  <Ic size={14} d={<><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></>}/>
                  {hasFilters&&<div style={{position:"absolute",top:-3,right:-3,width:8,height:8,borderRadius:"50%",background:"#ef4444",border:"2px solid var(--c-card)"}}/>}
                </button>
                <div style={{display:"flex",alignItems:"center",gap:3,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:6,padding:2}}>
                  <button onClick={()=>setListMode("compact")} title="Vue compacte" style={{display:"flex",alignItems:"center",justifyContent:"center",width:26,height:24,borderRadius:4,border:"none",cursor:"pointer",background:listMode==="compact"?"var(--c-accent)":"transparent",color:listMode==="compact"?"#fff":"var(--c-muted)",transition:"all .15s"}}>
                    <Ic size={12} d={<><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>}/>
                  </button>
                  <button onClick={()=>setListMode("detailed")} title="Vue détaillée" style={{display:"flex",alignItems:"center",justifyContent:"center",width:26,height:24,borderRadius:4,border:"none",cursor:"pointer",background:listMode==="detailed"?"var(--c-accent)":"transparent",color:listMode==="detailed"?"#fff":"var(--c-muted)",transition:"all .15s"}}>
                    <Ic size={12} d={<><path d="M3 5h18v4H3zM3 13h18v4H3z"/></>}/>
                  </button>
                </div>
              </div>
              {filtersOpen&&(
                <div style={{display:"flex",gap:8,marginBottom:10,marginTop:4,flexWrap:"wrap",alignItems:"flex-end"}}>
                  <MultiSel id="f-clients" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterClients} onChange={setFilterClients} options={clients.map(c=>c.nom).sort()} placeholder="Tous clients" searchable/>
                  <MultiSel id="f-statuts" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterStatuts} onChange={setFilterStatuts} options={sortedStatuts.map(s=>s.nom)} placeholder="Tous statuts"/>
                  <MultiSel id="f-prios" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterPrios} onChange={setFilterPrios} options={PRIORITES} placeholder="Toutes priorités"/>
                  <MultiSel id="f-assignees" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterAssignees} onChange={setFilterAssignees} options={users.map(u=>`${u.prenom} ${u.nom}`).sort()} placeholder="Tous assignés" searchable/>
                  <MultiSel id="f-logiciels" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterLogiciels} onChange={setFilterLogiciels} options={logiciels.map(l=>l.nom).sort()} placeholder="Tous logiciels"/>
                  <MultiSel id="f-types" openId={activeFilterId} setOpenId={setActiveFilterId} value={filterTypes} onChange={setFilterTypes} options={types.filter(t=>!t.archived).map(t=>t.nom).sort()} placeholder="Tous types"/>
                  <div style={{display:"flex",flexDirection:"column",gap:4}}>
                    <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>Du</label>
                    <input type="date" value={filterDateFrom} onChange={e=>setFilterDateFrom(e.target.value)} style={{padding:"6px 8px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:4}}>
                    <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>Au</label>
                    <input type="date" value={filterDateTo} onChange={e=>setFilterDateTo(e.target.value)} style={{padding:"6px 8px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12,outline:"none"}}/>
                  </div>
                  {hasFilters&&(
                    <button onClick={resetAll} style={{display:"flex",alignItems:"center",gap:4,padding:"5px 12px",borderRadius:6,border:"1px solid #ef4444",background:"#ef444412",color:"#ef4444",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}><XI size={12}/> Réinitialiser les filtres</button>
                  )}
                </div>
              )}
              </>;})()}

              <div style={{borderRadius:10,border:"1px solid var(--c-border)",overflow:"hidden",background:"var(--c-card)"}}>
                <div style={{overflowX:"auto",WebkitOverflowScrolling:"touch"}}>
                <table style={{width:"100%",borderCollapse:"collapse",minWidth:isMobile?600:800}}>
                  <thead><tr style={{borderBottom:"1px solid var(--c-border)"}}>
                    <th style={{width:28}}/>
                    {colOrder.map(key=>{const col=ALL_COLS.find(c=>c.key===key);if(!col)return null;return(
                      <th key={key} draggable onDragStart={()=>setDragCol(key)} onDragOver={e=>e.preventDefault()} onDrop={()=>handleColDrop(key)} onClick={()=>toggleSort(key)} style={{padding:"10px 10px",textAlign:"left",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:".5px",color:sortCol===key?"var(--c-accent)":"var(--c-muted)",whiteSpace:"nowrap",cursor:"grab",userSelect:"none",background:dragCol===key?"var(--c-row-hover)":"transparent",transition:"background .15s"}}>
                        {col.label} {sortCol===key?(sortDir==="asc"?"▲":"▼"):""}
                      </th>
                    );})}
                  </tr></thead>
                  <tbody>
                    {filtered.length===0&&<tr><td colSpan={colOrder.length+1} style={{padding:32,textAlign:"center",color:"var(--c-muted)",fontStyle:"italic"}}>Aucun dossier trouvé</td></tr>}
                    {filtered.map(d=>{
                      const pad=listMode==="detailed"?"14px 10px":"10px";
                      const cellMap={
                        dateOuverture:<td key="dateOuverture" style={{padding:pad,fontSize:11,color:"var(--c-muted)",whiteSpace:"nowrap"}}><div>{fmtD(d.dateOuverture)}</div><div style={{fontSize:10,opacity:.7}}>{d.dateOuverture?new Date(d.dateOuverture).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}):""}</div></td>,
                        id:<td key="id" style={{padding:pad,fontFamily:"monospace",fontSize:11,color:"var(--c-muted)"}}>{d.id}</td>,
                        titre:<td key="titre" style={{padding:pad,maxWidth:listMode==="detailed"?360:240}}><div style={{fontWeight:600,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.titre}</div>{listMode==="detailed"&&d.typeDossier&&<div style={{marginTop:3}}><span style={{fontSize:9,padding:"1px 6px",borderRadius:3,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)",color:"var(--c-muted)",fontWeight:600}}>{d.typeDossier}</span></div>}{listMode==="detailed"&&d.demandes&&<div style={{marginTop:4,fontSize:11,color:"var(--c-muted)",lineHeight:1.5,whiteSpace:"normal",display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{d.demandes}</div>}</td>,
                        client:<td key="client" style={{padding:pad,fontSize:12}}>{d.client}</td>,
                        assignee:<td key="assignee" style={{padding:pad,fontSize:12}}>{d.assignee?(()=>{const au=users.find(x=>x.id===d.assignee);return au?<Avatar user={au} size={26}/>:"—";})():<span style={{color:"var(--c-muted)",fontStyle:"italic"}}>—</span>}</td>,
                        logiciel:<td key="logiciel" style={{padding:pad,fontSize:12}}>{d.logiciel}</td>,
                        statut:<td key="statut" style={{padding:pad}}><Badge label={d.statut} color={sColor(d.statut)}/></td>,
                      };
                      return(
                        <tr key={d.id} onClick={()=>openEdit(d)} style={{borderBottom:"1px solid var(--c-border)",cursor:"pointer",transition:"background .1s",verticalAlign:listMode==="detailed"?"top":"middle",borderLeft:d.statut==="Clos"?"3px solid #22c55e":"3px solid transparent"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                          <td style={{padding:listMode==="detailed"?"14px 4px 14px 10px":"10px 4px 10px 10px",width:28,textAlign:"center"}}>{d.priorite==="Critique"?<Ic size={16} color="#ef4444" d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>:d.priorite==="Haute"?<Ic size={16} color="#f59e0b" d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>:null}</td>
                          {colOrder.map(key=>cellMap[key]||null)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            </>
          )}


          {/* FORM */}
          {view==="form"&&(
            <div style={{maxWidth:780,margin:"0 auto",padding:isMobile?"0":"0"}}>
              <div style={{display:"flex",alignItems:"center",gap:12,margin:"0 0 20px",flexWrap:"wrap"}}>
                <Btn onClick={()=>{if(current)closeEditForm();else setView("list");}} variant="ghost" small><Back size={14}/> Retour</Btn>
                <h2 style={{margin:0,fontSize:20,fontWeight:800,flex:1}}>
                  {current?"Modifier le dossier":"Nouveau dossier"}{current&&<span style={{fontWeight:800,fontSize:28,color:"var(--c-accent)",marginLeft:12,fontFamily:"monospace",letterSpacing:"-1px"}}>#{form.id}</span>}
                </h2>
                {current&&(()=>{
                  const isTooLong=!form.dateCloture&&fmtDuration(form.dateOuverture)==="trop longtemps 😴";
                  return(
                  <div style={{display:"flex",alignItems:"baseline",gap:isMobile?6:12,flexShrink:0,position:"relative"}}>
                    <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600,textTransform:"uppercase",letterSpacing:".3px"}}>Ouvert le</span>
                    <span style={{fontSize:10,color:"var(--c-muted)"}}>{fmtDT(form.dateOuverture)}</span>
                    {form.dateCloture&&<>
                      <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600,textTransform:"uppercase",letterSpacing:".3px"}}>Clos le</span>
                      <span style={{fontSize:10,color:"#22c55e",fontWeight:600}}>{fmtDT(form.dateCloture)}</span>
                    </>}
                    <span style={{fontSize:9,color:"var(--c-muted)",fontWeight:600,textTransform:"uppercase",letterSpacing:".3px"}}>{form.dateCloture?"Durée":"Depuis"}</span>
                    <span style={{fontSize:11,fontWeight:700,color:form.dateCloture?"#22c55e":(isTooLong?"#ef4444":"var(--c-accent)"),padding:"2px 8px",borderRadius:4,background:form.dateCloture?"#22c55e14":(isTooLong?"#ef444414":"var(--c-comment-bg)")}}>{fmtDuration(form.dateOuverture,form.dateCloture)}</span>
                    {isTooLong&&<div style={{position:"absolute",right:-8,top:"100%",width:1,display:"flex",flexDirection:"column",alignItems:"center",zIndex:5}}>
                      <div style={{width:1,background:"#94a3b8",animation:"spiderThread 2.5s ease-in-out forwards"}}/>
                      <svg width="16" height="18" viewBox="0 0 16 18" style={{animation:"spiderDangle 2.5s ease-in-out forwards",opacity:0}}>
                        <ellipse cx="8" cy="7" rx="4" ry="3.5" fill="#1e293b" opacity=".8"/>
                        <ellipse cx="8" cy="12" rx="5" ry="4.5" fill="#1e293b" opacity=".8"/>
                        <g stroke="#1e293b" strokeWidth=".8" fill="none" opacity=".7">
                          <path d="M3 7Q0 3 1 1"/><path d="M13 7Q16 3 15 1"/>
                          <path d="M2 10Q-1 8 0 6"/><path d="M14 10Q17 8 16 6"/>
                          <path d="M3 13Q0 15 0 17"/><path d="M13 13Q16 15 16 17"/>
                          <path d="M4 14Q2 17 1 18"/><path d="M12 14Q14 17 15 18"/>
                        </g>
                        <circle cx="6" cy="6" r=".8" fill="#ef4444"/><circle cx="10" cy="6" r=".8" fill="#ef4444"/>
                      </svg>
                    </div>}
                  </div>);
                })()}
              </div>
              {formClientObj?.observationDossier&&(()=>{
                const obs=formClientObj.observationDossier;
                const isSingleLine=!obs.includes("\n")&&obs.length<120;
                return(
                <div style={{padding:isSingleLine?"8px 14px":"10px 14px",borderRadius:8,background:isDark?"#422006":"#fef3c7",border:"1px solid "+(isDark?"#f59e0b":"#fbbf24"),display:"flex",alignItems:isSingleLine?"center":"flex-start",gap:10,marginBottom:12}}>
                  <span style={{fontSize:18,animation:"blink 1.5s ease-in-out infinite",flexShrink:0}}>ℹ️</span>
                  <div style={{fontSize:12,color:isDark?"#fbbf24":"#92400e",fontWeight:isSingleLine?600:500,lineHeight:1.5}}>{obs}</div>
                </div>);
              })()}
              <Card style={form.statut==="Clos"?{border:"2px solid #22c55e",boxShadow:"0 0 16px #22c55e22"}:undefined}>
                <div style={{display:"flex",flexDirection:"column",gap:20}}>
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    <div className="pmh-form-grid" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:16}}>
                      <div style={{display:"flex",flexDirection:"column",gap:4}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <div style={{display:"flex",alignItems:"center",gap:6}}>
                            <label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>Client <span style={{color:"#ef4444"}}>*</span></label>
                            {formClientObj&&formClientObj.serveur&&<span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"2px 8px",borderRadius:4,background:isDark?"#1e3a5f":"#dbeafe",color:isDark?"#93c5fd":"#1e40af",fontSize:11,fontWeight:700,letterSpacing:".3px"}}><Ic size={11} color="currentColor" d={<><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><circle cx="6" cy="6" r="1"/><circle cx="6" cy="18" r="1"/></>}/>{formClientObj.serveur}</span>}
                          </div>
                          {form.client&&<button onMouseDown={e=>e.preventDefault()} onClick={()=>{setShowClientInfo(v=>!v);}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-accent)",fontSize:11,fontWeight:600,padding:0,display:"flex",alignItems:"center",gap:3}}><Ic size={12} d={<><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 22V12h6v10"/></>}/> {showClientInfo?"Masquer":"Voir infos"}</button>}
                        </div>
                        <ValWrap show={validationErrors.includes("client")}><SearchSel value={form.client} onChange={v=>{updateForm(f=>({...f,client:v,contacts:[]}));setShowClientInfo(false);setShowContactInfo(false);setValidationErrors(e=>e.filter(x=>x!=="client"));}} options={activeClients.map(c=>c.nom)} required placeholder="— Sélectionner un client —"/></ValWrap>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",gap:4}}>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <label style={{fontSize:11,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px"}}>Contacts</label>
                          <div style={{display:"flex",gap:8}}>
                            {form.client&&!newContact&&<button onClick={()=>{setNewContact({nom:"",prenom:"",fonction:"",fixe1:"",fixe2:"",mobile1:"",mobile2:"",email:"",observation:""});setShowContactInfo(false);}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-accent)",fontSize:11,fontWeight:600,padding:0,display:"flex",alignItems:"center",gap:3}}><Plus size={12}/> Nouveau</button>}
                          </div>
                        </div>
                        {newContact?(
                          <div style={{display:"flex",flexDirection:"column",gap:6,padding:10,borderRadius:6,border:"1px dashed var(--c-accent)",background:"var(--c-comment-bg)"}}>
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                              <input placeholder="Prénom" value={newContact.prenom} onChange={e=>setNewContact(c=>({...c,prenom:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                              <input placeholder="Nom *" value={newContact.nom} onChange={e=>setNewContact(c=>({...c,nom:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                              <input placeholder="Fonction" value={newContact.fonction} onChange={e=>setNewContact(c=>({...c,fonction:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                            </div>
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                              <input placeholder="Fixe 1" value={newContact.fixe1} onChange={e=>setNewContact(c=>({...c,fixe1:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                              <input placeholder="Fixe 2" value={newContact.fixe2} onChange={e=>setNewContact(c=>({...c,fixe2:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                            </div>
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                              <input placeholder="Mobile 1" value={newContact.mobile1} onChange={e=>setNewContact(c=>({...c,mobile1:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                              <input placeholder="Mobile 2" value={newContact.mobile2} onChange={e=>setNewContact(c=>({...c,mobile2:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                            </div>
                            <div><input placeholder="Email" value={newContact.email} onChange={e=>setNewContact(c=>({...c,email:e.target.value}))} style={{width:"100%",padding:"6px 8px",borderRadius:4,border:`1px solid ${!isEmailValid(newContact.email)?"#ef4444":"var(--c-border)"}`,background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>{!isEmailValid(newContact.email)&&<div style={{fontSize:10,color:"#ef4444",marginTop:2}}>Email invalide</div>}</div>
                            <input placeholder="Observation" value={newContact.observation} onChange={e=>setNewContact(c=>({...c,observation:e.target.value}))} style={{padding:"6px 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                            <div style={{display:"flex",gap:6,justifyContent:"flex-end"}}>
                              <Btn onClick={()=>setNewContact(null)} variant="ghost" small>Annuler</Btn>
                              <Btn onClick={()=>{
                                if(!newContact.nom.trim())return;
                                const ct={id:gid(),...newContact};
                                setClients(p=>p.map(c=>c.nom===form.client?{...c,contacts:[...c.contacts,ct]}:c));
                                updateForm(f=>({...f,contacts:[...(f.contacts||[]),fmtContactName(ct)]}));
                                setNewContact(null);
                                showToast("Contact créé");
                              }} small><Plus size={12}/> Créer</Btn>
                            </div>
                          </div>
                        ):(
                          <ContactChipSel
                            contacts={form.contacts||[]}
                            onChange={v=>updateForm(f=>({...f,contacts:v}))}
                            options={formContactOpts.filter(o=>{const val=typeof o==="string"?o:o.value;return!(form.contacts||[]).includes(val);})}
                            placeholder={form.client?"+ Ajouter un contact":"— Client d'abord —"}
                            clientContacts={formClientObj?.contacts||[]}
                            onContactClick={cn=>{setShowContactInfo(cn);}}
                            onRemove={cn=>{if(showContactInfo===cn)setShowContactInfo(false);}}
                          />
                        )}
                      </div>
                    </div>

                    {/* Client info — full width below */}
                    {showClientInfo&&formClientObj&&(()=>{
                      const cl=formClientObj;
                      const inp=(lbl,field)=><div style={{display:"flex",flexDirection:"column",gap:2}}>
                        <span style={{fontSize:10,color:"var(--c-muted)",fontWeight:600}}>{lbl}</span>
                        <input value={cl[field]||""} onChange={e=>updateClientInStore(cl.nom,{[field]:e.target.value})} style={{padding:"5px 8px",borderRadius:4,border:`1px solid ${field==="email"&&!isEmailValid(cl[field])?"#ef4444":"var(--c-border)"}`,background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                        {field==="email"&&!isEmailValid(cl[field])&&<div style={{fontSize:10,color:"#ef4444"}}>Email invalide</div>}
                      </div>;
                      return(
                        <div style={{padding:12,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-comment-bg)",fontSize:12,display:"flex",flexDirection:"column",gap:8}}>
                          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                            <div style={{fontWeight:700,fontSize:12,color:"var(--c-accent)"}}>Fiche client — {cl.nom}</div>
                            <button onClick={()=>{setView("admin");setAdminTab("clients");setTimeout(()=>{const cEvt=new CustomEvent("pmh-open-client",{detail:cl.id});window.dispatchEvent(cEvt);},100);}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-accent)",fontSize:11,fontWeight:600,padding:0,display:"flex",alignItems:"center",gap:3,textDecoration:"underline"}}><Ic size={12} d={<><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></>}/> Ouvrir la fiche complète</button>
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 2fr",gap:8}}>
                            {inp("Nom","nom")}
                            {inp("Adresse","adresse")}
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
                            {inp("Téléphone","tel")}
                            {inp("Email","email")}
                            {inp("Serveur","serveur")}
                          </div>
                          {inp("Observation dossiers","observationDossier")}
                        </div>
                      );
                    })()}

                    {/* Contact info — full width below */}
                    {showContactInfo&&form.client&&(()=>{
                      const clObj=clients.find(c=>c.nom===form.client);
                      if(!clObj)return null;
                      const ctName=typeof showContactInfo==="string"?showContactInfo:(form.contacts||[])[0];
                      if(!ctName)return null;
                      const ct=clObj.contacts.find(c=>fmtContactName(c)===ctName);
                      if(!ct)return null;
                      const cinp=(lbl,field)=><div style={{display:"flex",flexDirection:"column",gap:2}}>
                        <span style={{fontSize:10,color:"var(--c-muted)",fontWeight:600}}>{lbl}</span>
                        <input value={ct[field]||""} onChange={e=>{updateContactInStore(form.client,ct.id,{[field]:e.target.value});}} style={{padding:"5px 8px",borderRadius:4,border:`1px solid ${field==="email"&&!isEmailValid(ct[field])?"#ef4444":"var(--c-border)"}`,background:"var(--c-input)",color:"var(--c-text)",fontSize:12}}/>
                        {field==="email"&&!isEmailValid(ct[field])&&<div style={{fontSize:10,color:"#ef4444"}}>Email invalide</div>}
                      </div>;
                      return(
                        <div style={{padding:12,borderRadius:8,border:"1px solid var(--c-border)",background:"var(--c-comment-bg)",fontSize:12,display:"flex",flexDirection:"column",gap:8}}>
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                            <div style={{fontWeight:700,fontSize:12,color:"var(--c-accent)"}}>Fiche contact — {ct.prenom} {ct.nom}</div>
                            <button onClick={()=>setShowContactInfo(false)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><XI size={14}/></button>
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
                            {cinp("Prénom","prenom")}
                            {cinp("Nom","nom")}
                            {cinp("Fonction","fonction")}
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":"1fr 1fr 1fr 1fr",gap:8}}>
                            {cinp("Fixe 1","fixe1")}
                            {cinp("Fixe 2","fixe2")}
                            {cinp("Mobile 1","mobile1")}
                            {cinp("Mobile 2","mobile2")}
                          </div>
                          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                            {cinp("Email","email")}
                            {cinp("Observation","observation")}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr 1fr",gap:isMobile?10:16}}>
                    {(()=>{
                      const clientLV=formClientObj?.logiciels_versions||[];
                      const clientLogNoms=clientLV.map(lv=>lv.logiciel);
                      const logOpts=clientLogNoms.length>0?logiciels.filter(l=>clientLogNoms.includes(l.nom)).map(l=>l.nom):logiciels.map(l=>l.nom);
                      const selLV=clientLV.find(lv=>lv.logiciel===form.logiciel);
                      const logObj=logiciels.find(l=>l.nom===form.logiciel);
                      const allVersions=(logObj?.versions||[]).map(v=>v.nom);
                      const clientVersions=selLV?(selLV.versions||[]).filter(v=>allVersions.includes(v)):allVersions;
                      return <>
                        <ValWrap show={validationErrors.includes("logiciel")}><Sel label="Logiciel" value={form.logiciel} onChange={v=>{updateForm(f=>({...f,logiciel:v,version:"",categorie:""}));setValidationErrors(e=>e.filter(x=>x!=="logiciel"));}} options={logOpts} required/></ValWrap>
                        <Sel label="Version" value={form.version||""} onChange={v=>updateForm(f=>({...f,version:v}))} options={clientVersions} placeholder={form.logiciel?"— Version —":"— Logiciel d'abord —"}/>
                        <ValWrap show={validationErrors.includes("categorie")}><SearchSel label="Catégorie" value={form.categorie} onChange={v=>{updateForm(f=>({...f,categorie:v}));setValidationErrors(e=>e.filter(x=>x!=="categorie"));}} options={(logObj?.categories||[]).map(c=>c.nom)} required placeholder={form.logiciel?"— Catégorie —":"— Logiciel d'abord —"}/></ValWrap>
                      </>;
                    })()}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr 1fr":(form.statut!=="Clos"?"1fr 1fr 1fr auto":"1fr 1fr 1fr"),gap:16,alignItems:"flex-end"}}>
                    <AssigneeSel label="Assigné à" value={form.assignee} onChange={v=>updateForm(f=>({...f,assignee:v}))} users={users} currentUserId={loggedUser?.id}/>
                    <PrioSel label="Priorité" value={form.priorite} onChange={v=>updateForm(f=>({...f,priorite:v}))} options={PRIORITES} required/>
                    <Sel label="Statut" value={form.statut} onChange={v=>updateForm(f=>({...f,statut:v}))} options={sortedStatuts.map(s=>s.nom)} required noEmpty/>
                    {form.statut!=="Clos"&&<Btn onClick={()=>{
                      // In create mode, first create the dossier
                      if(!current){
                        const errs=[];
                        if(!form.client)errs.push("client");
                        if(!form.logiciel)errs.push("logiciel");
                        if(!form.categorie)errs.push("categorie");
                        if(!form.titre?.trim())errs.push("titre");
                        if(!form.typeDossier)errs.push("typeDossier");
                        if(!form.demandes?.trim())errs.push("demandes");
                        if(errs.length>0){setValidationErrors(errs);setTimeout(()=>setValidationErrors([]),4000);return;}
                        setValidationErrors([]);
                        const hist=[{date:new Date().toISOString(),auteur:loggedUser?`${loggedUser.prenom} ${loggedUser.nom}`:"",champ:"Création",ancien:"",nouveau:"Dossier créé"}];
                        const newDossier={...form,historique:hist};
                        setDossiers(p=>[newDossier,...p]);
                        setCurrent(form.id);setSnapshot({...newDossier});
                        showToast("Dossier créé");
                      }
                      const clientObj=clients.find(cl=>cl.nom===form.client);
                      const recipients=(form.contacts||[]).map(cn=>{
                        const ct=clientObj?.contacts.find(c=>fmtContactName(c)===cn);
                        return ct?{name:cn,email:ct.email||""}:{name:cn,email:""};
                      }).filter(r=>r.email);
                      const bodyText=`Bonjour,\n\nNous avons le plaisir de vous informer que votre dossier #${form.id} a été traité.\n\n𝗥𝗲́𝗽𝗼𝗻𝘀𝗲 𝗮𝗽𝗽𝗼𝗿𝘁𝗲́𝗲 :\n${form.reponses||"(aucune réponse saisie)"}\n\n𝗥𝗮𝗽𝗽𝗲𝗹 𝗱𝗲 𝘃𝗼𝘁𝗿𝗲 𝗱𝗲𝗺𝗮𝗻𝗱𝗲 :\n${form.demandes||"(aucune demande)"}\n\nCordialement,\nL'équipe PMH Support`;
                      setEmailBodyHtml(bodyText.replace(/\n/g,"<br/>"));
                      setCloseModal({
                        id:current||form.id,
                        subject:`[PMH] Clôture du dossier #${form.id} — ${form.titre}`,
                        recipients,
                      });
                    }} variant="success" style={{height:35,borderRadius:6}}><Ic size={13} d="M20 6L9 17l-5-5"/> Clore</Btn>}
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"3fr 1fr 1fr",gap:16}}>
                    <ValWrap show={validationErrors.includes("titre")}><Inp label="Titre du dossier" value={form.titre} onChange={v=>{updateForm(f=>({...f,titre:v}));setValidationErrors(e=>e.filter(x=>x!=="titre"));}} required placeholder="Décrivez brièvement le problème…" spellCheck/></ValWrap>
                    <ValWrap show={validationErrors.includes("typeDossier")}><Sel label="Type de dossier" value={form.typeDossier||""} onChange={v=>{updateForm(f=>({...f,typeDossier:v}));setValidationErrors(e=>e.filter(x=>x!=="typeDossier"));}} options={types.filter(t=>!t.archived).map(t=>t.nom)} placeholder="— Type —" required/></ValWrap>
                    <Sel label="Origine" value={form.origine||"Téléphone"} onChange={v=>updateForm(f=>({...f,origine:v}))} options={["Téléphone","Email","Interne"]} required noEmpty/>
                  </div>
                  <ValWrap show={validationErrors.includes("demandes")}><TA label="Demande" value={form.demandes} onChange={v=>{updateForm(f=>({...f,demandes:v}));setValidationErrors(e=>e.filter(x=>x!=="demandes"));}} rows={4} placeholder="Détaillez la demande du client…" required spellCheck/></ValWrap>
                  <TA label="Réponse" value={form.reponses} onChange={v=>updateForm(f=>({...f,reponses:v}))} rows={4} placeholder="Réponse apportée au client…" spellCheck/>

                  {/* Tabbed: Commentaires / Historique / Autres dossiers */}
                  <div>
                    {(()=>{
                      const autresDossiers=form.client?dossiers.filter(d=>d.client===form.client&&d.statut!=="Clos"&&d.id!==form.id):[];
                      const clientConnexions=formClientObj?.connexions_serveur||[];
                      return <>
                    <div style={{display:"flex",gap:0,borderBottom:"2px solid var(--c-border)",marginBottom:12,flexWrap:"wrap"}}>
                      {[{key:"commentaires",label:`Commentaires (${form.commentaires.length})`},{key:"historique",label:`Historique (${(form.historique||[]).length})`},{key:"pj",label:`Pièces jointes (${(form.piecesJointes||[]).length})`},{key:"autres",label:`Autres dossiers client (${autresDossiers.length})`},{key:"connexions",label:`Connexions serveur (${clientConnexions.length})`}].map(t=>(
                        <button key={t.key} onClick={()=>setFormTab(t.key)} style={{padding:"8px 14px",background:"none",border:"none",borderBottom:formTab===t.key?"2px solid var(--c-accent)":"2px solid transparent",marginBottom:-2,color:formTab===t.key?"var(--c-accent)":"var(--c-muted)",fontSize:11,fontWeight:formTab===t.key?700:500,cursor:"pointer",transition:"color .15s"}}>{t.label}</button>
                      ))}
                    </div>
                    {formTab==="commentaires"&&<Commentaires items={form.commentaires} onChange={c=>updateForm(f=>({...f,commentaires:c}))} users={users} loggedUser={loggedUser} onTag={(taggedUser,commentText)=>{
                      setNotifications(ns=>[{id:gid(),date:new Date().toISOString(),read:false,text:`${loggedUser.prenom} ${loggedUser.nom} vous a mentionné dans un commentaire du dossier "${form.titre}"`,dossierId:current||form.id},...ns]);
                    }}/>}
                    {formTab==="historique"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:0}}>
                        {(form.historique||[]).length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucun historique</p>}
                        {[...(form.historique||[])].reverse().map((h,i)=>(
                          <div key={i} style={{display:"flex",gap:12,padding:"8px 0",borderBottom:"1px solid var(--c-border)",fontSize:12,alignItems:"flex-start"}}>
                            <div style={{flex:"0 0 130px",color:"var(--c-muted)",fontSize:11,whiteSpace:"nowrap",paddingTop:1}}>{fmtDT(h.date)}</div>
                            <div style={{flex:1}}>
                              <span style={{fontWeight:600,color:"var(--c-text)"}}>{h.champ}</span>
                              {h.champ==="Création"?(
                                <span style={{color:"var(--c-muted)",marginLeft:6}}>— Dossier créé</span>
                              ):h.ancien==="(modifié)"?(
                                <span style={{color:"var(--c-muted)",marginLeft:6}}>— contenu modifié</span>
                              ):(
                                <span style={{color:"var(--c-muted)",marginLeft:6}}>: <span style={{textDecoration:"line-through",opacity:.7}}>{h.ancien}</span> → <span style={{color:"var(--c-text)",fontWeight:500}}>{h.nouveau}</span></span>
                              )}
                              {h.auteur&&<span style={{marginLeft:8,fontSize:10,color:"var(--c-accent)",fontWeight:500}}>— {h.auteur}</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {formTab==="autres"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:0}}>
                        {autresDossiers.length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucun autre dossier en cours pour ce client</p>}
                        {autresDossiers.map(d=>(
                          <div key={d.id} onClick={()=>{window.open(window.location.href.split("#")[0]+`#dossier=${d.id}`,"_blank");}} style={{display:"flex",gap:12,padding:"10px 0",borderBottom:"1px solid var(--c-border)",cursor:"pointer",alignItems:"flex-start"}} onMouseOver={e=>e.currentTarget.style.background="var(--c-row-hover)"} onMouseOut={e=>e.currentTarget.style.background="transparent"}>
                            <div style={{flex:"0 0 auto",paddingTop:2}}>
                              {d.priorite==="Critique"?<Ic size={14} color="#ef4444" d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>:d.priorite==="Haute"?<Ic size={14} color="#f59e0b" d="M12 9v2m0 4h.01M12 2l9.5 16.5H2.5L12 2z"/>:<div style={{width:14}}/>}
                            </div>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{display:"flex",alignItems:"center",gap:6}}>
                                <span style={{fontSize:11,fontFamily:"monospace",color:"var(--c-accent)",fontWeight:700}}>#{d.id}</span>
                                <span style={{fontSize:12,fontWeight:600,color:"var(--c-text)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{d.titre}</span>
                              </div>
                              <div style={{fontSize:10,color:"var(--c-muted)",marginTop:2}}>{d.logiciel}{d.version?` v${d.version}`:""} — {d.categorie}</div>
                              {d.demandes&&<div style={{fontSize:11,color:"var(--c-muted)",marginTop:4,lineHeight:1.4,display:"-webkit-box",WebkitLineClamp:3,WebkitBoxOrient:"vertical",overflow:"hidden"}}>{d.demandes}</div>}
                            </div>
                            <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,flexShrink:0}}>
                              <Badge label={d.statut} color={sColor(d.statut)}/>
                              <div style={{display:"flex",alignItems:"center",gap:4}}><span style={{fontSize:10,color:"var(--c-muted)",whiteSpace:"nowrap"}}>{fmtD(d.dateOuverture)}</span><Ic size={10} color="var(--c-muted)" d={<><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></>}/></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {formTab==="pj"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:10}}>
                        <label style={{cursor:"pointer",alignSelf:"flex-start"}}>
                          <input type="file" multiple style={{display:"none"}} onChange={e=>{
                            const files=Array.from(e.target.files);
                            const newPJ=files.map(f=>{
                              return new Promise(resolve=>{
                                const reader=new FileReader();
                                reader.onload=ev=>resolve({id:gid(),name:f.name,size:f.size,type:f.type,date:new Date().toISOString(),data:ev.target.result});
                                reader.readAsDataURL(f);
                              });
                            });
                            Promise.all(newPJ).then(results=>{
                              updateForm(fm=>({...fm,piecesJointes:[...(fm.piecesJointes||[]),...results]}));
                            });
                            e.target.value="";
                          }}/>
                          <span style={{display:"inline-flex",alignItems:"center",gap:5,padding:"6px 14px",borderRadius:6,border:"1px solid var(--c-accent)",background:"var(--c-accent)10",color:"var(--c-accent)",fontSize:12,fontWeight:600,cursor:"pointer"}}><Plus size={13}/> Ajouter des fichiers</span>
                        </label>
                        {(form.piecesJointes||[]).length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucune pièce jointe</p>}
                        {(form.piecesJointes||[]).map(pj=>(
                          <div key={pj.id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-comment-bg)"}}>
                            <div style={{width:32,height:32,borderRadius:6,background:"var(--c-accent)16",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                              {pj.type?.startsWith("image/")?<Ic size={16} color="var(--c-accent)" d={<><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></>}/>:<Ic size={16} color="var(--c-accent)" d={<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></>}/>}
                            </div>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:12,fontWeight:600,color:"var(--c-text)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{pj.name}</div>
                              <div style={{fontSize:10,color:"var(--c-muted)",marginTop:1}}>{(pj.size/1024).toFixed(0)} Ko — {fmtDT(pj.date)}</div>
                            </div>
                            {pj.type?.startsWith("image/")&&pj.data&&<img src={pj.data} style={{width:40,height:40,borderRadius:4,objectFit:"cover",flexShrink:0}} alt=""/>}
                            {pj.data&&<a href={pj.data} download={pj.name} onClick={e=>e.stopPropagation()} style={{display:"flex",alignItems:"center",justifyContent:"center",width:28,height:28,borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",cursor:"pointer",flexShrink:0,color:"var(--c-muted)"}} title="Télécharger"><Ic size={13} d={<><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>}/></a>}
                            <button onClick={()=>updateForm(fm=>({...fm,piecesJointes:(fm.piecesJointes||[]).filter(p=>p.id!==pj.id)}))} style={{display:"flex",alignItems:"center",justifyContent:"center",width:28,height:28,borderRadius:4,border:"1px solid #ef444444",background:"#ef444410",cursor:"pointer",flexShrink:0,color:"#ef4444"}} title="Supprimer"><Trash size={13}/></button>
                          </div>
                        ))}
                      </div>
                    )}
                    {formTab==="connexions"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:0}}>
                        {clientConnexions.length===0&&<p style={{fontSize:12,color:"var(--c-muted)",fontStyle:"italic",margin:0}}>Aucune connexion serveur pour ce client</p>}
                        {clientConnexions.map(cx=>(
                          <div key={cx.id} style={{padding:"10px 0",borderBottom:"1px solid var(--c-border)"}}>
                            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                              <span style={{padding:"2px 8px",borderRadius:4,background:"var(--c-accent)16",color:"var(--c-accent)",fontSize:10,fontWeight:700}}>{cx.mode||"—"}</span>
                              {cx.ip&&<span style={{fontSize:12,fontFamily:"monospace",color:"var(--c-text)",fontWeight:600}}>{cx.ip}{cx.port?`:${cx.port}`:""}</span>}
                            </div>
                            <div style={{display:"grid",gridTemplateColumns:"auto auto 1fr",gap:8,fontSize:11}}>
                              {cx.teamviewer&&<div><span style={{color:"var(--c-muted)"}}>TeamViewer: </span><span style={{fontFamily:"monospace",fontWeight:500}}>{cx.teamviewer}</span></div>}
                              {cx.mdp&&<div><span style={{color:"var(--c-muted)"}}>MDP: </span><span style={{fontFamily:"monospace",fontWeight:500}}>{cx.mdp}</span></div>}
                              {cx.commentaire&&<div><span style={{color:"var(--c-muted)"}}>Note: </span>{cx.commentaire}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                      </>;
                    })()}
                  </div>

                  <div style={{display:"flex",gap:10,justifyContent:"flex-end",paddingTop:8,borderTop:"1px solid var(--c-border)"}}>
                    {current&&<Btn onClick={()=>{if(confirm("Supprimer ce dossier ?"))deleteDossier(current);}} variant="danger"><Trash size={13}/> Supprimer</Btn>}
                    <div style={{flex:1}}/>
                    {current?(
                      <Btn onClick={closeEditForm} variant="ghost"><Back size={14}/> Fermer</Btn>
                    ):(
                      <>
                        <Btn onClick={()=>setView("list")} variant="ghost">Annuler</Btn>
                        <Btn onClick={createDossier}><Save size={15}/> Créer le dossier</Btn>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          )}
        </main>
      </div>

      {/* ─── Close Dossier Email Modal ─── */}
      {closeModal&&<>
        <div onClick={()=>setCloseModal(null)} style={{position:"fixed",inset:0,background:"#00000055",zIndex:200}}/>
        <div style={{position:"fixed",top:"50%",left:"50%",transform:"translate(-50%,-50%)",zIndex:201,background:"var(--c-card)",border:"1px solid var(--c-border)",borderRadius:14,width:"calc(100vw - 32px)",maxWidth:640,maxHeight:"90vh",display:"flex",flexDirection:"column",boxShadow:"0 20px 60px #00000044"}}>
          <div style={{padding:"16px 20px",borderBottom:"1px solid var(--c-border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{fontWeight:700,fontSize:15,color:"var(--c-text)"}}>Clôturer & Envoyer l'email</div>
            <button onClick={()=>setCloseModal(null)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--c-muted)",padding:2}}><XI size={18}/></button>
          </div>
          <div style={{flex:1,overflowY:"auto",padding:20,display:"flex",flexDirection:"column",gap:14}}>
            <div>
              <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px",marginBottom:4,display:"block"}}>Destinataires</label>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {closeModal.recipients.map((r,i)=>(
                  <span key={i} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:4,background:"var(--c-accent)",color:"#fff",fontSize:11,fontWeight:500}}>
                    {r.name} &lt;{r.email}&gt;
                    <button onClick={()=>setCloseModal(m=>({...m,recipients:m.recipients.filter((_,j)=>j!==i)}))} style={{background:"none",border:"none",color:"#fff",cursor:"pointer",padding:0,fontSize:13,opacity:.7}}>&times;</button>
                  </span>
                ))}
                {closeModal.recipients.length===0&&<span style={{fontSize:12,color:"#ef4444",fontWeight:600}}>Aucun destinataire (aucun contact avec email)</span>}
              </div>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px",marginBottom:4,display:"block"}}>Objet</label>
              <input value={closeModal.subject} onChange={e=>setCloseModal(m=>({...m,subject:e.target.value}))} style={{width:"100%",padding:"8px 10px",borderRadius:6,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:13}}/>
            </div>
            <div>
              <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px",marginBottom:4,display:"block"}}>Message</label>
              {/* Formatting toolbar */}
              <div style={{display:"flex",gap:2,padding:"4px 6px",borderRadius:"6px 6px 0 0",border:"1px solid var(--c-border)",borderBottom:"none",background:"var(--c-comment-bg)",flexWrap:"wrap",alignItems:"center"}}>
                {[
                  {cmd:"bold",icon:"B",style:{fontWeight:800}},
                  {cmd:"italic",icon:"I",style:{fontStyle:"italic"}},
                  {cmd:"underline",icon:"U",style:{textDecoration:"underline"}},
                ].map(b=>(
                  <button key={b.cmd} onMouseDown={e=>{e.preventDefault();document.execCommand(b.cmd,false,null);}} style={{width:26,height:26,borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,...b.style}} title={b.cmd}>{b.icon}</button>
                ))}
                <div style={{width:1,height:18,background:"var(--c-border)",margin:"0 4px"}}/>
                <label style={{position:"relative",cursor:"pointer"}}>
                  <input type="color" value={closeModal.textColor||"#1f2328"} onChange={e=>{document.execCommand("foreColor",false,e.target.value);setCloseModal(m=>({...m,textColor:e.target.value}));}} style={{position:"absolute",opacity:0,width:0,height:0}}/>
                  <div style={{width:26,height:26,borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer"}} title="Couleur du texte">
                    <span style={{fontSize:12,fontWeight:700,color:closeModal.textColor||"var(--c-text)"}}>A</span>
                    <div style={{position:"absolute",bottom:3,left:5,right:5,height:2,borderRadius:1,background:closeModal.textColor||"var(--c-text)"}}/>
                  </div>
                </label>
                <div style={{width:1,height:18,background:"var(--c-border)",margin:"0 4px"}}/>
                <label style={{cursor:"pointer"}}>
                  <input type="file" accept="image/*" multiple style={{display:"none"}} onChange={e=>{
                    Array.from(e.target.files).forEach(f=>{const r=new FileReader();r.onload=ev=>{document.execCommand("insertImage",false,ev.target.result);};r.readAsDataURL(f);});
                    e.target.value="";
                  }}/>
                  <div style={{height:26,padding:"0 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-muted)",display:"flex",alignItems:"center",gap:4,cursor:"pointer",fontSize:11,fontWeight:500}} title="Insérer des images">
                    <Ic size={12} d={<><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></>}/> Image
                  </div>
                </label>
                <label style={{cursor:"pointer"}}>
                  <input type="file" multiple style={{display:"none"}} onChange={e=>{
                    const files=Array.from(e.target.files);
                    setCloseModal(m=>({...m,attachments:[...(m.attachments||[]),...files.map(f=>({name:f.name,size:f.size}))]}));
                    e.target.value="";
                  }}/>
                  <div style={{height:26,padding:"0 8px",borderRadius:4,border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-muted)",display:"flex",alignItems:"center",gap:4,cursor:"pointer",fontSize:11,fontWeight:500}} title="Pièces jointes">
                    <Ic size={12} d={<><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></>}/> Pièce jointe
                  </div>
                </label>
              </div>
              <div contentEditable suppressContentEditableWarning ref={el=>{if(el&&!el.dataset.init){el.innerHTML=emailBodyHtml;el.dataset.init="1";editorRef.current=el;}}} onInput={e=>{setEmailBodyHtml(e.currentTarget.innerHTML);}} style={{width:"100%",padding:"10px 12px",borderRadius:"0 0 6px 6px",border:"1px solid var(--c-border)",background:"var(--c-input)",color:"var(--c-text)",fontSize:13,minHeight:180,fontFamily:"inherit",lineHeight:1.6,outline:"none",overflowY:"auto",maxHeight:300,whiteSpace:"pre-wrap",wordBreak:"break-word"}} spellCheck lang="fr"/>
              {/* Attachments list */}
              {(closeModal.attachments||[]).length>0&&(
                <div style={{display:"flex",flexWrap:"wrap",gap:4,marginTop:6}}>
                  {(closeModal.attachments||[]).map((a,i)=>(
                    <span key={i} style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:4,background:"var(--c-comment-bg)",border:"1px solid var(--c-border)",fontSize:10,color:"var(--c-text)"}}>
                      <Ic size={10} d={<><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></>}/> {a.name} <span style={{color:"var(--c-muted)"}}>({(a.size/1024).toFixed(0)} Ko)</span>
                      <button onClick={()=>setCloseModal(m=>({...m,attachments:(m.attachments||[]).filter((_,j)=>j!==i)}))} style={{background:"none",border:"none",color:"var(--c-muted)",cursor:"pointer",padding:0,fontSize:12}}>&times;</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            {/* Email preview */}
            <div>
              <label style={{fontSize:10,fontWeight:600,color:"var(--c-label)",textTransform:"uppercase",letterSpacing:".5px",marginBottom:6,display:"block"}}>Aperçu de l'email</label>
              <div style={{border:"1px solid var(--c-border)",borderRadius:8,overflow:"hidden",background:"#ffffff"}}>
                <div style={{background:"linear-gradient(135deg,#1e40af 0%,#1f6feb 100%)",padding:"20px 24px",textAlign:"center"}}>
                  <div style={{fontWeight:900,fontSize:24,color:"#fff",letterSpacing:"-1px"}}>Comète</div>
                  <div style={{fontSize:11,color:"#fff",opacity:.7,marginTop:2}}>Gestion pour la sécurité privée</div>
                </div>
                <div style={{padding:24,color:"#1f2328",fontSize:13,lineHeight:1.7}}>
                  <div dangerouslySetInnerHTML={{__html:emailBodyHtml}} style={{marginBottom:20}}/>
                  {(closeModal.attachments||[]).length>0&&(
                    <div style={{padding:"8px 12px",borderRadius:6,background:"#f0f4f8",border:"1px solid #e2e8f0",marginBottom:12,fontSize:11,color:"#64748b"}}>
                      <span style={{fontWeight:600}}>Pièces jointes :</span> {(closeModal.attachments||[]).map(a=>a.name).join(", ")}
                    </div>
                  )}
                  <div style={{background:"#f8fafc",border:"1px solid #e2e8f0",borderRadius:8,padding:16,textAlign:"center",marginTop:12}}>
                    <div style={{fontWeight:700,fontSize:14,color:"#1f2328",marginBottom:8}}>Êtes-vous satisfait de notre réponse ?</div>
                    <div style={{fontSize:12,color:"#64748b",marginBottom:12}}>Cliquez sur la note qui correspond à votre niveau de satisfaction</div>
                    <div style={{display:"flex",justifyContent:"center",gap:6,flexWrap:"wrap"}}>
                      {[
                        {emoji:"😡",label:"Très insatisfait",note:1,bg:"#fee2e2",border:"#fca5a5"},
                        {emoji:"😕",label:"Insatisfait",note:2,bg:"#fef3c7",border:"#fcd34d"},
                        {emoji:"😐",label:"Neutre",note:3,bg:"#f0f4f8",border:"#cbd5e1"},
                        {emoji:"🙂",label:"Satisfait",note:4,bg:"#d1fae5",border:"#6ee7b7"},
                        {emoji:"🤩",label:"Très satisfait",note:5,bg:"#dbeafe",border:"#93c5fd"},
                      ].map(s=>(
                        <div key={s.note} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                          <div style={{width:40,height:40,borderRadius:8,background:s.bg,border:`1px solid ${s.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,cursor:"default"}}>{s.emoji}</div>
                          <div style={{fontSize:8,color:"#64748b",fontWeight:500}}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{marginTop:20,paddingTop:12,borderTop:"1px solid #e2e8f0",textAlign:"center",fontSize:10,color:"#94a3b8"}}>
                    Cet email a été envoyé automatiquement par PMH by IA — Si vous répondez à ce message, cela va automatiquement réouvrir ce dossier.
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div style={{padding:"14px 20px",borderTop:"1px solid var(--c-border)",display:"flex",gap:8,justifyContent:"flex-end",flexWrap:"wrap"}}>
            <Btn onClick={()=>setCloseModal(null)} variant="ghost">Annuler</Btn>
            <Btn onClick={(e)=>{
              fireConfetti(e);
              const id=closeModal.id;
              setTimeout(()=>{closeDossier(id);setCloseModal(null);},500);
              showToast("Dossier clos sans email");
            }} variant="ghost">Clore sans envoyer</Btn>
            <Btn onClick={(e)=>{
              fireConfetti(e);
              const id=closeModal.id;
              setTimeout(()=>{closeDossier(id);setCloseModal(null);},500);
              showToast("Dossier clos & email envoyé");
            }} variant="success"><Ic size={13} d="M20 6L9 17l-5-5"/> Clore & Envoyer</Btn>
          </div>
        </div>
      </>}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&display=swap');
        *,*::before,*::after{box-sizing:border-box;}
        body{margin:0;}
        input::placeholder,textarea::placeholder{color:var(--c-muted);opacity:.6;}
        input:focus,textarea:focus,select:focus{border-color:var(--c-accent)!important;box-shadow:0 0 0 2px #1f6feb33;}
        @keyframes fadeInUp{from{opacity:0;transform:translateX(-50%) translateY(12px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}
        @keyframes blink{0%,100%{opacity:1;}50%{opacity:.3;}}
        @keyframes spiderThread{0%{height:0;}100%{height:50px;}}
        @keyframes spiderDangle{0%{opacity:0;transform:translateY(-50px);}30%{opacity:1;transform:translateY(0);}50%{transform:translateY(-5px);}65%{transform:translateY(3px);}80%{transform:translateY(-2px);}100%{opacity:1;transform:translateY(0);}}
        ::-webkit-scrollbar{width:6px;height:6px;}
        ::-webkit-scrollbar-track{background:transparent;}
        ::-webkit-scrollbar-thumb{background:var(--c-border);border-radius:3px;}
      `}</style>
    </div>
  );
}
