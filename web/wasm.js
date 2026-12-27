const {instance} = await WebAssembly.instantiateStreaming(fetch(new URL('./hemogrid.wasm', import.meta.url)));
export default instance.exports;
