import {
  BoxGeometry, BufferGeometry, CanvasTexture, CustomBlending, DynamicDrawUsage, Group, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry,
  ShaderMaterial, type ShaderMaterialParameters,
} from 'three';
import { neuronKey, type Activations } from '../model/network';
import { NODES, type NodeInfo } from './layout';
import * as glsl from './shaders';
import type { Uniforms } from './uniforms';

/** Blending untuk warna premultiplied. */
export const GLOW: ShaderMaterialParameters = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneMinusSrcAlphaFactor,
};

const LAST = NODES[NODES.length - 1].layer;

interface Batch {
  nodes: NodeInfo[];
  level: InstancedBufferAttribute;
  off?: InstancedBufferAttribute;
}

function instanced(base: BufferGeometry, nodes: NodeInfo[], center = (n: NodeInfo) => n.position) {
  const geometry = new InstancedBufferGeometry();
  geometry.index = base.index;
  geometry.attributes = { ...base.attributes };
  geometry.instanceCount = nodes.length;
  const level = new InstancedBufferAttribute(new Float32Array(nodes.length), 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute('aCenter', new InstancedBufferAttribute(Float32Array.from(nodes.flatMap(center)), 3));
  geometry.setAttribute('aId', new InstancedBufferAttribute(Float32Array.from(nodes, (n) => NODES.indexOf(n)), 1));
  geometry.setAttribute('aIndex', new InstancedBufferAttribute(Float32Array.from(nodes, (n) => n.index), 1));
  geometry.setAttribute('aLevel', level);
  return { geometry, level };
}

function glyphAtlas(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size * 10;
  canvas.height = size;
  const texture = new CanvasTexture(canvas);
  const draw = () => {
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, size);
    ctx.font = `700 ${size * 0.72}px "Mona Sans Variable", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    for (let d = 0; d < 10; d++) ctx.fillText(String(d), (d + 0.5) * size, size * 0.54);
    texture.needsUpdate = true;
  };
  draw();
  void document.fonts.load('700 90px "Mona Sans Variable"', '0123456789').then(draw);
  return texture;
}

export class Nodes {
  readonly group = new Group();
  private batches: Batch[] = [];

  constructor(uniforms: Uniforms) {
    const input = NODES.filter((n) => n.layer === 0);
    const inner = NODES.filter((n) => n.layer > 0);
    const output = NODES.filter((n) => n.layer === LAST);

    this.solid(new BoxGeometry(0.66, 0.66, 0.5), input, uniforms, 1);
    for (let layer = 1; layer <= LAST; layer++) {
      const nodes = inner.filter((n) => n.layer === layer);
      this.solid(new IcosahedronGeometry(nodes[0].radius, 5), nodes, uniforms, 0);
    }

    const halo = instanced(new PlaneGeometry(1, 1), inner);
    this.add(halo.geometry, new ShaderMaterial({
      ...GLOW, uniforms, vertexShader: glsl.haloVertex, fragmentShader: glsl.haloFragment,
    }), 2);
    this.batches.push({ nodes: inner, level: halo.level });

    const label = instanced(new PlaneGeometry(1, 1), output, ({ position: [x, y, z] }) => [x * 1.42, y * 1.42, z]);
    this.add(label.geometry, new ShaderMaterial({
      ...GLOW,
      uniforms: { ...uniforms, uGlyphs: { value: glyphAtlas() } },
      vertexShader: glsl.labelVertex,
      fragmentShader: glsl.labelFragment,
    }), 3);
    this.batches.push({ nodes: output, level: label.level });
  }

  update(shown: Activations, peaks: number[], disabled: ReadonlySet<string>): void {
    for (const { nodes, level, off } of this.batches) {
      nodes.forEach((n, i) => {
        level.array[i] = shown[n.layer][n.index] / peaks[n.layer];
        if (off) off.array[i] = disabled.has(neuronKey(n.layer, n.index)) ? 1 : 0;
      });
      level.needsUpdate = true;
      if (off) off.needsUpdate = true;
    }
  }

  private solid(base: BufferGeometry, nodes: NodeInfo[], uniforms: Uniforms, box: number): void {
    const { geometry, level } = instanced(base, nodes);
    const off = new InstancedBufferAttribute(new Float32Array(nodes.length), 1).setUsage(DynamicDrawUsage);
    geometry.setAttribute('aOff', off);
    this.add(geometry, new ShaderMaterial({
      uniforms: { ...uniforms, uBox: { value: box } },
      vertexShader: glsl.nodeVertex,
      fragmentShader: glsl.nodeFragment,
    }), 0);
    this.batches.push({ nodes, level, off });
  }

  private add(geometry: BufferGeometry, material: ShaderMaterial, order: number): void {
    const mesh = new Mesh(geometry, material);
    // Posisi dihitung di shader, jadi kotak pembatas bawaan tidak berlaku.
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    this.group.add(mesh);
  }
}
