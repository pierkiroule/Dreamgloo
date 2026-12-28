declare module 'magic-wand-tool' {
 type Raster={data:Uint8Array|Uint8ClampedArray;width:number;height:number;bytes:number};
 type Bitmap={data:Uint8Array;width:number;height:number;bounds:{minX:number;minY:number;maxX:number;maxY:number}};
 type Contour={points:{x:number;y:number}[];inner:boolean;label:number};
 const wand:{floodFill:(image:Raster,x:number,y:number,threshold:number)=>Bitmap|null;traceContours:(mask:Bitmap)=>Contour[];simplifyContours:(contours:Contour[],tolerance:number,count:number)=>Contour[]};
 export default wand;
}
