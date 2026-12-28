// The air between the eye and things: thicker near the ground, thinning with height, and lit up towards the sun. Every lit surface gets it in place of plain fog.
import * as THREE from 'three';
// A lamp that gives nothing is skipped: most of them are dark most of the time.
THREE.ShaderChunk.lights_pars_begin = THREE.ShaderChunk.lights_pars_begin.replaceAll('light.visible = true;', 'light.visible = ( light.color != vec3( 0.0 ) );');
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
/** Light the air sends to the eye when looking at an angle with cosine `m` to the sun. The same in the sky, so that far land melts into it. */
export const GLOW = (m: string) => `( .03 * pow( max( ${m}, 0. ), 3. ) + .1 * pow( max( ${m}, 0. ), 9. ) )`;
const LIT = '( defined( STANDARD ) || defined( LAMBERT ) ) && NUM_DIR_LIGHTS > 0';
/** Adds the sun's glow to `airC`, the colour of the air. */
const SUN = `vec3 airC = fogColor; float airM = 0.;
#if ${LIT}
  airM = dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ); airC += directionalLights[ 0 ].color * ${GLOW('airM')};
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ ${SUN}
  float airF = smoothstep( fogNear, fogFar, vFogDepth );
  #if ${LIT}
  { // a layer of haze some 350 m deep; not in tunnels, whose fog ends near
    float up = dot( - vViewPosition, viewMatrix[ 1 ].xyz ) / 350., thin = abs( up ) < .01 ? 1. : ( 1. - exp( - clamp( up, - 3., 20. ) ) ) / clamp( up, - 3., 20. );
    float open = smoothstep( 1200., 2400., fogFar ), t = max( 0., vFogDepth - 60. ) * 1.7 / fogFar * min( thin, 2.2 );
    airF = max( airF, ( 1. - exp( - t * ( 1. + .7 * pow( max( airM, 0. ), 4. ) ) ) ) * open );
  }
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, airC, airF ); }
#endif`;
/** For mountains and woods far away: on a clear day even the farthest range stays a blue outline. */
export const HAZE = `#ifdef USE_FOG
{ ${SUN}
  float hzF = 1.0 - exp( - max( 0., vFogDepth - fogNear ) / ( fogFar * 1.15 ) ), clr = smoothstep( 5000., 15000., fogFar ); hzF = min( hzF, mix( 1., .7, clr ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, airC * mix( vec3( .74, .87, 1.0 ), vec3( 1. ), max( hzF * hzF * mix( 1., .5, clr ), .8 * pow( max( airM, 0. ), 3. ) ) ), hzF ); }
#endif`;
