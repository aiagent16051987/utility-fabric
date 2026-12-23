export const LOCAL_AI_MODEL={
 id:"Xenova/all-MiniLM-L6-v2",
 revision:"751bff37182d3f1213fa05d7196b954e230abad9",
 license:"Apache-2.0",
 runtime:"Transformers.js 4.3.2",
 quantization:"q8"
} as const;
export interface SemanticDocument {id:string;title:string;description:string;}
export interface SemanticMatch {document:SemanticDocument;score:number;}
type EmbeddingTensor={tolist:()=>number[][]};
type FeaturePipeline=(texts:string[],options:{pooling:"mean";normalize:true})=>Promise<EmbeddingTensor>;
type TransformersModule={pipeline:(task:"feature-extraction",model:string,options:{dtype:"q8";revision:string})=>Promise<FeaturePipeline>};
export function cosineSimilarity(a:number[],b:number[]):number{
 if(a.length===0||a.length!==b.length)throw new Error("Embedding vectors must have the same non-zero dimensions.");
 let dot=0,normA=0,normB=0;
 for(let i=0;i<a.length;i++){const x=a[i]!,y=b[i]!;if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error("Embedding vector contains a non-finite value.");dot+=x*y;normA+=x*x;normB+=y*y;}
 if(normA===0||normB===0)return 0;
 return dot/(Math.sqrt(normA)*Math.sqrt(normB));
}
export function rankSemanticMatches(queryVector:number[],documents:SemanticDocument[],documentVectors:number[][],limit=5):SemanticMatch[]{
 if(documents.length!==documentVectors.length)throw new Error("Every semantic document must have exactly one embedding.");
 if(!Number.isInteger(limit)||limit<1||limit>50)throw new Error("Result limit must be between 1 and 50.");
 return documents.map((document,index)=>({document,score:cosineSimilarity(queryVector,documentVectors[index]!)})).sort((a,b)=>b.score-a.score||a.document.id.localeCompare(b.document.id)).slice(0,limit);
}
async function loadPipeline():Promise<FeaturePipeline>{
 const packageName="@huggingface/transformers";
 const module=await import(/* @vite-ignore */ packageName) as TransformersModule;
 return module.pipeline("feature-extraction",LOCAL_AI_MODEL.id,{dtype:"q8",revision:LOCAL_AI_MODEL.revision});
}
export class LocalSemanticSearch {
 private pipelinePromise:Promise<FeaturePipeline>|undefined;
 private documentVectors:number[][]|undefined;
 constructor(private readonly documents:SemanticDocument[]){}
 async initialize(onStatus?:(message:string)=>void):Promise<void>{
  if(this.documentVectors)return;
  if(!this.pipelinePromise){this.pipelinePromise=loadPipeline().catch(error=>{this.pipelinePromise=undefined;throw error;});}
  onStatus?.("Loading the optional on-device embedding model. First download is approximately 23 MB plus runtime assets.");
  const pipeline=await this.pipelinePromise;
  onStatus?.("Computing local embeddings for the module catalogue…");
  const output=await pipeline(this.documents.map(d=>d.title+". "+d.description),{pooling:"mean",normalize:true});
  const vectors=output.tolist();
  if(vectors.length!==this.documents.length||vectors.some(v=>!Array.isArray(v)||v.length!==384))throw new Error("The local model returned an unexpected embedding shape.");
  this.documentVectors=vectors;
  onStatus?.("Local semantic model ready. Query text remains in this browser.");
 }
 async search(query:string,limit=5):Promise<SemanticMatch[]>{
  const clean=query.trim();
  if(clean.length<3||clean.length>300)throw new Error("Enter a search phrase between 3 and 300 characters.");
  if(!this.documentVectors||!this.pipelinePromise)throw new Error("Load the local AI model before searching.");
  const pipeline=await this.pipelinePromise;
  const output=await pipeline([clean],{pooling:"mean",normalize:true});
  const vectors=output.tolist();
  if(vectors.length!==1||vectors[0]!.length!==384)throw new Error("The local model returned an unexpected query embedding shape.");
  return rankSemanticMatches(vectors[0]!,this.documents,this.documentVectors,limit);
 }
}
