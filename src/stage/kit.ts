import {
  CanvasTexture,
  ExtrudeGeometry,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const makeMaterials = () => ({
  paint: new MeshPhysicalMaterial({ color: '#ffae00', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  white: new MeshPhysicalMaterial({ color: '#f7f5ef', roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  inner: new MeshStandardMaterial({ color: '#d2d4d7', roughness: 0.7 }),
  dark: new MeshPhysicalMaterial({ color: '#1e2024', roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }),
  rubber: new MeshStandardMaterial({ color: '#1a1b1d', roughness: 0.82 }),
  metal: new MeshStandardMaterial({ color: '#cfd2d6', roughness: 0.32, metalness: 0.8 }),
  coal: new MeshPhysicalMaterial({ color: '#1f1e21', roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.45 }),
  glass: new MeshPhysicalMaterial({ color: '#0d1a26', roughness: 0.06, clearcoat: 1 }),
  lamp: new MeshStandardMaterial({ color: '#fff6dc', emissive: '#ffe9b0', emissiveIntensity: 0.5, roughness: 0.3 }),
  go: new MeshStandardMaterial({ color: '#2fd07f', emissive: '#1fae66', emissiveIntensity: 0.8 }),
  leaf: new MeshStandardMaterial({ color: '#3f9a4b', roughness: 0.6 }),
  orange: new MeshPhysicalMaterial({ color: '#f07d12', roughness: 0.55, clearcoat: 0.2 }),
  crust: new MeshStandardMaterial({ color: '#a85a1a', roughness: 0.75 }),
  blue: new MeshPhysicalMaterial({ color: '#2f6fe4', roughness: 0.45, clearcoat: 0.3 }),
  gold: new MeshStandardMaterial({ color: '#f3bd52', roughness: 0.2, metalness: 1 }),
  /** Set by the chapter. */
  accent: new MeshPhysicalMaterial({ color: '#f0441f', roughness: 0.42, clearcoat: 0.4 }),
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

export const slab = (w: number, h: number, d: number, r = 0.05, smooth = 3) => new RoundedBoxGeometry(w, h, d, smooth, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

/** A solid turned on a lathe with softened rims. It stands on the y axis, centred on the origin. */
export function round(top: number, bottom: number, h: number, soft = 0.05, sides = 48) {
  const r = Math.min(soft, h / 2, top, bottom);
  const line = [new Vector2(0, -h / 2)];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    line.push(new Vector2(bottom - r + Math.sin(a) * r, -h / 2 + r - Math.cos(a) * r));
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    line.push(new Vector2(top - r + Math.cos(a) * r, h / 2 - r + Math.sin(a) * r));
  }
  line.push(new Vector2(0, h / 2));
  return new LatheGeometry(line, sides);
}

/** The same solid lying along z, like a wheel or a lens. */
export const barrel = (front: number, back: number, depth: number, soft = 0.05, sides = 48) => round(front, back, depth, soft, sides).rotateX(Math.PI / 2);

/** A closed outline whose corners are rounded by `r`. */
export function outline(points: [number, number][], r: number): Shape {
  const shape = new Shape();
  points.forEach((corner, i) => {
    const here = new Vector2(...corner);
    const toward = (other: [number, number]) => {
      const side = new Vector2(...other).sub(here);
      return here.clone().add(side.setLength(Math.min(r, side.length() / 2)));
    };
    const start = toward(points[(i + points.length - 1) % points.length]);
    const end = toward(points[(i + 1) % points.length]);
    if (i) shape.lineTo(start.x, start.y);
    else shape.moveTo(start.x, start.y);
    shape.quadraticCurveTo(here.x, here.y, end.x, end.y);
  });
  shape.closePath();
  return shape;
}

const corners = (w: number, h: number): [number, number][] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];

/** An outline given depth `d` along z, centred on z = 0, with rounded edges. */
export function solid(shape: Shape, d: number, edge = 0.05): BufferGeometry {
  const e = Math.min(edge, d / 2.05);
  const body = new ExtrudeGeometry(shape, { depth: d - e * 2, bevelEnabled: true, bevelSize: e, bevelOffset: -e, bevelThickness: e, bevelSegments: 5, curveSegments: 10 });
  return toCreasedNormals(body.translate(0, 0, -(d / 2 - e)), 0.7);
}

/** A flat body with round corners, facing z. */
export const panel = (w: number, h: number, d: number, corner: number, edge = 0.05) => solid(outline(corners(w, h), corner), d, edge);

/** A flat picture with round corners. */
export function face(w: number, h: number, corner: number): BufferGeometry {
  const flat = new ShapeGeometry(outline(corners(w, h), corner), 10);
  const at = flat.getAttribute('position');
  const uv = flat.getAttribute('uv');
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
  return flat;
}

/** The printed label on a tracker. */
export function label(): MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#fbfaf6';
  c.fillRect(0, 0, 1024, 640);
  c.fillStyle = '#16130d';
  c.textBaseline = 'top';
  c.font = '210px Tanker, Impact, sans-serif';
  c.fillText('GPS', 76, 70);
  c.font = '600 50px Switzer, sans-serif';
  c.fillText('9-36 V DC', 76, 312);
  let x = 76;
  for (let i = 0; x < 940; i++) {
    const w = 5 + ((i * 7) % 4) * 5;
    c.fillRect(x, 420, w, 140);
    x += w + 7 + ((i * 5) % 3) * 6;
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return new MeshStandardMaterial({ map, roughness: 0.55 });
}

/** Joins the meshes that sit directly in a group into one per material. Hundreds of bolts and lugs become a few draws. */
export function fuse(group: Group) {
  const byMaterial = new Map<Material & { map?: unknown }, Mesh[]>();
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
      if (!material.map) flat.deleteAttribute('uv');
      return flat.applyMatrix4(mesh.matrix);
    });
    group.remove(...meshes);
    add(group, mergeGeometries(pieces), material, 0, 0, 0, !material.transparent);
    pieces.forEach((g) => g.dispose());
  }
}
