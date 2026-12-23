import {LocalSemanticSearch,LOCAL_AI_MODEL,type SemanticDocument} from "../core/local-semantic-ai";
function el<K extends keyof HTMLElementTagNameMap>(tag:K,cls?:string,text?:string):HTMLElementTagNameMap[K]{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node;}
export function createLocalAiPanel(documents:SemanticDocument[]):HTMLElement{
 const panel=el("section","panel registry local-ai-panel");
 panel.append(el("p","eyebrow","OPTIONAL ON-DEVICE AI · SEMANTIC DISCOVERY"),el("h3",undefined,"Find utilities by meaning, not exact keywords"),el("p","fine","A real sentence-embedding neural model ranks local module descriptions. No generative chatbot, paid API or server inference. The model runs in your browser; the first opt-in download is about 23 MB plus runtime assets."));
 const query=el("input");query.type="search";query.placeholder="e.g. I need to verify a Pi app's payment flow";query.setAttribute("aria-label","Semantic AI query");
 const load=el("button",undefined,"Load local AI model");
 const search=el("button","secondary","Search with on-device AI");search.disabled=true;
 const controls=el("div","pi-lab-controls");controls.append(load,search);
 const status=el("p","fine","Model not loaded. No AI code or model weights are fetched until you click Load local AI model.");status.setAttribute("aria-live","polite");
 const results=el("div","ai-results");
 const note=el("p","fine","Model: "+LOCAL_AI_MODEL.id+" · revision "+LOCAL_AI_MODEL.revision.slice(0,12)+" · "+LOCAL_AI_MODEL.quantization+" · Apache-2.0. English-first semantic matching; similarity scores are not probabilities or engineering correctness scores.");
 panel.append(query,controls,status,results,note);
 const engine=new LocalSemanticSearch(documents);
 let ready=false;
 load.addEventListener("click",async()=>{
  load.disabled=true;status.textContent="Loading local AI model…";
  try{await engine.initialize(message=>{status.textContent=message;});ready=true;search.disabled=false;load.textContent="Local AI model ready";status.textContent="Model ready. You can search without sending query text to a server.";}
  catch(error){status.textContent="Local AI unavailable: "+(error instanceof Error?error.message:"model load failed")+". Core utilities remain usable without AI.";}
  finally{load.disabled=false;}
 });
 search.addEventListener("click",async()=>{
  if(!ready)return;
  search.disabled=true;status.textContent="Embedding query locally…";results.replaceChildren();
  try{
   const matches=await engine.search(query.value,5);
   if(!matches.length){results.append(el("p","fine","No close semantic matches."));}
   for(const match of matches){
    const card=el("article","ai-result"),title=el("strong",undefined,match.document.title),score=el("span","ai-score",Math.round(match.score*100)+"% similarity"),description=el("p","fine",match.document.description);
    card.append(title,score,description);results.append(card);
   }
   status.textContent="Ranked "+matches.length+" local matches. Similarity is relative, not a probability.";
  }catch(error){status.textContent=error instanceof Error?error.message:"Semantic search failed.";}
  finally{search.disabled=false;}
 });
 return panel;
}
