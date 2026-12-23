import {describe,expect,it} from "vitest";
import {cosineSimilarity,rankSemanticMatches,type SemanticDocument} from "../src/core/local-semantic-ai";
const docs:SemanticDocument[]=[{id:"a",title:"Payments",description:"Verify Pi payment approval and completion."},{id:"b",title:"Forms",description:"Validate structured form input."},{id:"c",title:"Evidence",description:"Create SHA-256 evidence digests."}];
describe("local semantic ranking primitives",()=>{
 it("returns one for identical vectors",()=>expect(cosineSimilarity([1,0],[1,0])).toBe(1));
 it("returns zero for orthogonal vectors",()=>expect(cosineSimilarity([1,0],[0,1])).toBe(0));
 it("ranks nearest semantic vector first",()=>{const ranked=rankSemanticMatches([1,0],docs,[[.99,.01],[0,1],[.1,.9]]);expect(ranked[0]?.document.id).toBe("a");});
 it("rejects mismatched vector dimensions",()=>expect(()=>cosineSimilarity([1,2],[1])).toThrow(/same non-zero dimensions/));
 it("rejects non-finite embedding values",()=>expect(()=>cosineSimilarity([NaN],[1])).toThrow(/non-finite/));
 it("requires one vector per document",()=>expect(()=>rankSemanticMatches([1],docs,[[1]])).toThrow(/exactly one embedding/));
 it("rejects unsafe result limits",()=>expect(()=>rankSemanticMatches([1],docs,[[1],[1],[1]],0)).toThrow(/between 1 and 50/));
});
