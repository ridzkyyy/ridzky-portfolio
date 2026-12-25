import {
  CanvasTexture,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const makeMaterials = () => ({
  paint: new MeshPhysicalMaterial({ color: '#ffb90f', roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
  white: new MeshPhysicalMaterial({ color: '#fbfaf6', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
  inner: new MeshStandardMaterial({ color: '#d9d5ca', roughness: 0.8 }),
  dark: new MeshStandardMaterial({ color: '#24262a', roughness: 0.65 }),
  rubber: new MeshStandardMaterial({ color: '#17181a', roughness: 0.92 }),
  metal: new MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.35, metalness: 0.7 }),
  coal: new MeshStandardMaterial({ color: '#2c2b2e', roughness: 0.75, flatShading: true }),
  glass: new MeshPhysicalMaterial({ color: '#1c2a36', roughness: 0.08, clearcoat: 1 }),
  lamp: new MeshStandardMaterial({ color: '#fff6dc', emissive: '#ffe9b0', emissiveIntensity: 0.5, roughness: 0.3 }),
  /** Set by the chapter. */
  accent: new MeshStandardMaterial({ color: '#f0441f', roughness: 0.45 }),
});

export type Materials = ReturnType<typeof makeMaterials>;

export function add(to: Group, geometry: BufferGeometry, material: Material, x: number, y: number, z: number, shadow = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  to.add(mesh);
  return mesh;
}

export const slab = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

export function lettering(text: string, width: number, height: number): MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = Math.round((1024 * height) / width);
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#16130d';
  c.font = `${canvas.height}px Tanker, Impact, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 512, canvas.height * 0.54, 1000);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({ map, transparent: true, roughness: 0.6 });
}

/** Joins the meshes that sit directly in a group into one per material. Hundreds of bolts and lugs become a few draws. */
export function fuse(group: Group) {
  const byMaterial = new Map<Material, Mesh[]>();
  for (const node of group.children) {
    if (!(node instanceof Mesh)) continue;
    const list = byMaterial.get(node.material) ?? [];
    list.push(node);
    byMaterial.set(node.material, list);
  }
  for (const [material, meshes] of byMaterial) {
    const pieces = meshes.map((mesh) => {
      mesh.updateMatrix();
      const flat: BufferGeometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      return flat.applyMatrix4(mesh.matrix);
    });
    group.remove(...meshes);
    add(group, mergeGeometries(pieces), material, 0, 0, 0, !material.transparent);
    pieces.forEach((g) => g.dispose());
  }
}
