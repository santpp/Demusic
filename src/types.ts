import type * as THREE from 'three';

/*
 * Conventions
 * World: metres, +X east, +Y up, -Z north. Large coordinates never reach the GPU: every
 * group is built around a local origin and the engine rebases the scene near the camera.
 * Vehicles: y = 0 is top of rail, -Z is forward, +X is right, x = 0 is the track centre.
 * "Side" is -1 for left and +1 for right, facing the direction of travel.
 */
export type Quality = 'low' | 'medium' | 'high';
export type Side = -1 | 1;
export type TrainId = 's442' | 'civia465' | 's446' | 'm3400' | 'm6000';
export type RouteId = 'C9F' | 'C9R' | 'C7F' | 'C7R' | 'C10F' | 'C10R' | 'C8F' | 'C8R' | 'C8BF' | 'C8BR' | 'C8SF' | 'C8SR' | 'MSF' | 'MSR' | 'L2F' | 'L2R';

export interface TrainPerf {
  massKg: number; powerW: number; maxSpeedKmh: number;
  accel: number;          // m/s2, starting
  serviceBrake: number;   // m/s2
  emergencyBrake: number; // m/s2
  jerk: number;           // m/s3
}

/** Live values the model may display. Speeds in km/h, pressures in bar. */
export interface CabState {
  speed: number; limit: number; target: number;
  /** -1 full service brake .. 0 coast .. +1 full power */
  lever: number; emergency: boolean; effort: number; // effort: -1..1 actually applied
  brakeCyl: number; brakePipe: number; mainRes: number; lineVolts: number; // V: 3000 or 600
  doors: [number, number]; doorsLocked: boolean; // openness 0..1 left, right
  headlights: boolean; cabLight: boolean; wipers: boolean; horn: boolean;
  nextStation: string; distance: number; line: string; destination: string;
  clock: string; aspect: 'green' | 'yellow' | 'red'; night: number; // 0 day .. 1 night or tunnel
  sys: TrainSystems;
}

/**
 * Everything the driver can operate. Set mesh.userData.action to one of these on every cab control, so a tap works it.
 * Switch-like controls toggle or step to the next position on each tap.
 */
export type CabAction =
  | 'lever' | 'emergency' | 'horn' | 'hornLow'
  | 'doorsL' | 'doorsR' | 'doorsClose'          // open or close one side; close both
  | 'battery' | 'panto' | 'breaker' | 'compressor' | 'reverser' | 'parking'
  | 'sand' | 'dynamic' | 'cruise'               // sand while held; electric brake on/off; hold the present speed
  | 'lights' | 'tail' | 'cabLight' | 'deskLight' | 'saloon' | 'wipers' | 'climate'
  | 'asfa' | 'asfaAck' | 'override' | 'isolate' | 'rearm' | 'vigilance' | 'pedal' // train protection on/off, acknowledge, rearm after a trip; dead-man on/off, press
  | 'announce' | 'announceDoors';

/** Position of every switch and the state of what it feeds. */
export interface TrainSystems {
  battery: boolean; panto: boolean; pantoUp: number; breaker: boolean; compressor: boolean; compressorRunning: boolean;
  reverser: 1 | 0 | -1; parking: boolean; sand: boolean; dynamic: boolean; cruise: number | null; // km/h
  head: 0 | 1 | 2; tail: boolean; cabLight: boolean; deskLight: boolean; saloon: 0 | 1 | 2; wipers: 0 | 1 | 2; climate: boolean;
  asfa: boolean; asfaAlert: boolean; tripped: boolean; vigilance: boolean; vigilanceAlert: boolean;
  mainRes: number; slipping: boolean;
}

export interface CarModel {
  /** Origin at the centre of the car on the track centre line, y = 0 at rail top. */
  group: THREE.Group;
  length: number;                 // over couplers / gangways
  /** Bogie pivots in car-local z (front is negative). The engine places the car on them. */
  pivots: [number, number];
  /** Bogie groups are children of `group`; the engine sets rotation.y. Shared (Jacobs) bogies belong to one car. */
  bogies: { group: THREE.Group; z: number }[];
}
export interface TrainModel {
  cars: CarModel[];               // cars[0] leads
  length: number;
  /** Driver's eye in cars[0] local space, and a default passenger viewpoint (car index + position, facing -Z). */
  eye: THREE.Vector3;
  passengerView: { car: number; pos: THREE.Vector3 };
  /** Detailed cab, child of cars[0].group. Engine toggles visibility: only shown in cab view or close by. */
  cab: THREE.Group;
  setDoors(side: Side, open: number): void;       // 0 closed .. 1 open, animates leaf positions
  setLights(o: { head: boolean; tail: boolean; interior: number }): void;
  /** Lights for a unit coupled backwards at the end of a train: its own front shows red and its other end is dark. */
  setRear?(o: { tail: boolean; interior: number }): void;
  setDestination(line: string, text: string): void;
  /** Driver's view on or off, for models that swap bodies between views. */
  setView?(cab: boolean): void;
  /** 0 lowered .. 1 raised. */
  setPantograph?(up: number): void;
  update(dt: number, s: CabState): void;          // needles, displays, levers, wheels, wipers
  dispose(): void;
}
export interface TrainDef { id: TrainId; name: string; perf: TrainPerf; build(q: Quality): TrainModel }

/** [s0, s1, d0, d1]: along-track range and lateral range from the player's track centre (right positive), metres. */
export type PlatformRect = [number, number, number, number];
export interface StationData { name: string; s: number; ug: boolean; plats: PlatformRect[]; /** Where trains stand, when only part of the platform lies beside their track. */ halt?: [number, number] }

/** Track-following frame, relative to the station's origin. */
export interface Frame { p: THREE.Vector3; t: THREE.Vector3; r: THREE.Vector3 } // position at rail top, tangent, right
export interface StationCtx {
  station: StationData; line: 'C-9' | 'C-7' | 'C-10' | 'C-8a' | 'C-8b' | 'Regional' | 'Línea 2'; route: RouteId;
  index: number; count: number; stationNames: string[]; // in running order
  frame(s: number): Frame;
  /** The player's train, and where its front stands when stopped here, in route metres. */
  train?: TrainId; stop?: number; /** Coaches in the player's train. */ coaches?: number; /** How busy the day is now, 0..1. */ rush?: number;
  /** Seconds of the day at which the player's train is due at a station, by index. */
  due?(i: number): number;
  /** Lateral offsets of every track (incl. player's 0) at s, right positive. */
  tracksAt(s: number): number[];
  /** Ground height relative to rail top at (s, d). Not meaningful underground. */
  /** Whether the line is in a tunnel there. */ tunnel?(s: number): boolean;
  groundAt(s: number, d: number): number;
  quality: Quality;
}
export interface StationModel {
  group: THREE.Group;
  /** Range in which the station supplies its own tunnel/cavern walls and roof. null when open air. */
  shell: [number, number] | null;
  /** Clock, next-train boards, passengers. open: doors open, 0..1. */
  update(dt: number, o: { clock: string; eta: string; open: number; night: number; trainS: number; /** Route metres of the doors on the platform side. */ doors?: number[] }): void;
  dispose(): void;
}
