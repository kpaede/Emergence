interface TestLeaf {
 view:{file?:{path:string}|null;save?:()=>Promise<void>};
 setViewState(state:{type:string}):Promise<void>;
 detach():void;
}
export function closeTestLeaves(this:void,leaves:readonly TestLeaf[],root:string):Promise<void>;
