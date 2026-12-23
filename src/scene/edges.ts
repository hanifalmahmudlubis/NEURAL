import {
  BufferAttribute, BufferGeometry, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, Mesh,
  PlaneGeometry, Points, ShaderMaterial,
} from 'three';
import { EDGES, NODES } from './layout';
import { GLOW } from './nodes';
import * as glsl from './shaders';
import type { Uniforms } from './uniforms';

/** Atribut koneksi, diulang `repeat` kali untuk partikel. */
function edgeArrays(repeat: number) {
  const count = EDGES.length * repeat;
  const from = new Float32Array(count * 3);
  const to = new Float32Array(count * 3);
  const ends = new Float32Array(count * 2);
  const edge = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const e = i % EDGES.length;
    from.set(NODES[EDGES[e].from].position, i * 3);
    to.set(NODES[EDGES[e].to].position, i * 3);
    ends.set([EDGES[e].from, EDGES[e].to], i * 2);
    edge[i] = e;
  }
  return { count, from, to, ends, edge };
}

export function createEdges(uniforms: Uniforms): Mesh {
  const strip = new PlaneGeometry(1, 1, 20, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.index = strip.index;
  geometry.setAttribute('position', strip.attributes.position);
  const { count, from, to, ends, edge } = edgeArrays(1);
  geometry.instanceCount = count;
  geometry.setAttribute('aFrom', new InstancedBufferAttribute(from, 3));
  geometry.setAttribute('aTo', new InstancedBufferAttribute(to, 3));
  geometry.setAttribute('aEnds', new InstancedBufferAttribute(ends, 2));
  geometry.setAttribute('aEdge', new InstancedBufferAttribute(edge, 1));

  const mesh = new Mesh(geometry, new ShaderMaterial({
    ...GLOW, side: DoubleSide, uniforms, vertexShader: glsl.edgeVertex, fragmentShader: glsl.edgeFragment,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return mesh;
}

/** Partikel yang berjalan di sepanjang koneksi. */
export function createFlow(uniforms: Uniforms, perEdge: number): Points {
  const { count, from, to, ends, edge } = edgeArrays(perEdge);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(from, 3));
  geometry.setAttribute('aFrom', new BufferAttribute(from, 3));
  geometry.setAttribute('aTo', new BufferAttribute(to, 3));
  geometry.setAttribute('aEnds', new BufferAttribute(ends, 2));
  geometry.setAttribute('aEdge', new BufferAttribute(edge, 1));
  geometry.setAttribute('aSeed', new BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
  return points(geometry, new ShaderMaterial({
    ...GLOW, uniforms, vertexShader: glsl.flowVertex, fragmentShader: glsl.flowFragment,
  }));
}

/** Partikel sekitar yang mengisi ruang di antara lapisan. */
export function createDust(uniforms: Uniforms, count: number): Points {
  const position = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    position.set([(Math.random() - 0.5) * 40, (Math.random() - 0.5) * 24, 12 - Math.random() * 56], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aSeed', new BufferAttribute(Float32Array.from({ length: count * 3 }, Math.random), 3));
  return points(geometry, new ShaderMaterial({
    ...GLOW, uniforms, vertexShader: glsl.dustVertex, fragmentShader: glsl.dustFragment,
  }));
}

function points(geometry: BufferGeometry, material: ShaderMaterial): Points {
  const object = new Points(geometry, material);
  object.frustumCulled = false;
  object.renderOrder = 2;
  return object;
}
