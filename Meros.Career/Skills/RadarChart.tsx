
import React from 'react';
import * as d3 from 'd3';
import { CareerPathStepEntity, SkillAlternativesGroupEntity, SkillEntity, SkillLiteModel, UserSkillEntity } from '../Meros.Career';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { getToString, Lite } from '@framework/Signum.Entities';
import { getSkillName } from './SkillLevel';
import { Color, Gradient } from '../../../Framework/Signum/React/Basics/Color';


export interface UserSkillPack {
  label: Lite<UserEntity> | Lite<CareerPathStepEntity>;
  color?: string;
  skills: SkillValue[];
  filled?: boolean;
}

export interface SkillValue {
  skill: Lite<SkillEntity>;
  value: number | null;
}

interface RadarChartProps {
  skills: {
    skill: Lite<SkillEntity>,
    ag: Lite<SkillAlternativesGroupEntity> | null
  }[];
  data: UserSkillPack[];
  w?: number;                // Width of the circle
  h?: number;                // Height of the circle
  margin?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };           // The margins of the SVG
  centerMargin?: number;
  labelFactor?: number;      // How much farther than the radius of the outer circle should the labels be placed
  groupLineFactor?: number;      // How much farther than the radius of the outer circle should the labels be placed
  opacityArea?: number;      // The opacity of the area of the blob
  dotRadius?: number;        // The size of the colored circles of each blob
  opacityBackground?: number;   // The opacity of the circles of each blob
  strokeWidth?: number;      // The width of the stroke around each blob
  roundStrokes?: boolean;    // If true the area and stroke will follow a round path (cardinal-closed)
  colorScheme?: string[]; // Color function
}

export function RadarChart({ data, ...props }: RadarChartProps): React.JSX.Element | null {

  const p = Object.assign({}, {
    w: 600,				//Width of the circle
    h: 600,				//Height of the circle
    margin: { top: 60, right: 100, bottom: 60, left: 100 }, //The margins of the SVG
    centerMargin: 0.1,
    labelFactor: 1.25, 	//How much farther than the radius of the outer circle should the labels be placed
    groupLineFactor: 1.08, 	//How much farther than the radius of the outer circle should the group line
    opacityArea: 0.35, 	//The opacity of the area of the blob
    dotRadius: 4, 			//The size of the colored circles of each blog
    opacityBackground: 0.05, 	//The opacity of the circles of each blob
    strokeWidth: 1, 		//The width of the stroke around each blob
    roundStrokes: false,	//If true the area and stroke will follow a round path (cardinal-closed)
    colorScheme: d3.schemeCategory10	//Color function
  }, props);
  
  const total = Math.max(3, p.skills.length);
  const radius = Math.min(p.w / 2, p.h / 2); 	//Radius of the outermost circle
  const angleSlice = Math.PI * 2 / total;		//The width in radians of each "slice"


  const [hover, setHover] = React.useState<UserSkillPack | null>(null);

  //Scale for the radius
  const rScale = p.skills.map(a => (a.skill.model as SkillLiteModel).numLevels).distinctBy().toMap(nl => nl, nl => d3.scaleLinear()
    .range([radius * p.centerMargin, radius])
    .domain([0, nl])
  );


  function getRScaleValue(sv: SkillValue) {
    return rScale.get((sv.skill.model as SkillLiteModel).numLevels)!(sv.value ?? 0);
  }

  var radarLine = d3.lineRadial<SkillValue>()
    .curve(p.roundStrokes ? d3.curveLinearClosed : d3.curveCardinalClosed)
    .radius(d => getRScaleValue(d))
    .angle((d, i) => i * angleSlice);


  return (
    <svg
      width={p.w + p.margin.left + p.margin.right}
      height={p.h + p.margin.top + p.margin.bottom}
      className={`radar`}
    >
      <g transform={`translate(${p.w / 2 + p.margin.left}, ${p.h / 2 + p.margin.top})`}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <defs>
            <radialGradient id="myGradient" gradientUnits="userSpaceOnUse" cx={0} cy={0} r={radius}>
              <stop offset="0%" stopColor="white" />
              <stop offset="100%" stopColor="#235fe0" />
              {/*<stop offset={((p.centerMargin / 2) * 100).toFixed(2) + "%"} stopColor="white" />*/}
              {/*{gradient.list.map(a => <stop key={a.value} offset={(100 * (p.centerMargin + (a.value * (1 - p.centerMargin)))).toFixed(2) + "%"} stopColor={a.color.toString()} />)}*/}
     
            </radialGradient>
          </defs>
        </defs>

        <g className="axisWrapper">
          <circle
            className="gridCircle"
            r={radius}
            style={{
              fill: "url(#myGradient)",
              fillOpacity: p.opacityBackground,
            }}
          />


          {p.skills.map((a, i) => ({ ...a, i })).filter(a => a.ag != null).groupBy(a => a.ag!).map((gr, j) => {

            const startRad = angleSlice * gr.elements.min(a => a.i)! - Math.PI / 2;
            const endRad = angleSlice * gr.elements.max(a => a.i)! - Math.PI / 2;
            const r = radius * p.groupLineFactor;

            const startX = r * Math.cos(startRad);
            const startY = r * Math.sin(startRad);
            const endX = r * Math.cos(endRad);
            const endY = r * Math.sin(endRad);

            const largeArcFlag = endRad - startRad <= Math.PI ? "0" : "1";

            // Path description for the arc
            const arcPath = `M ${startX} ${startY} A ${r} ${r} 0 ${largeArcFlag} 1 ${endX} ${endY}`;

            return (
              <path key={j} d={arcPath} stroke="#eee" fill="none" strokeWidth="4" >
                <title>{getToString(gr.key)}</title>
              </path>
            )

          })}

          {p.skills.map((d, i) => (
            <g key={`axis-${i}`} className="axis">
              <line
                x1={0}
                y1={0}
                x2={radius * 1.1 * Math.cos(angleSlice * i - Math.PI / 2)}
                y2={radius * 1.1 * Math.sin(angleSlice * i - Math.PI / 2)}
                className="line"
                style={{ stroke: "#999", strokeWidth: "1px" }}
              />
              <text
                className="legend"
                textAnchor="middle"
                dy="0.35em"
                x={radius * p.labelFactor * Math.cos(angleSlice * i - Math.PI / 2)}
                y={radius * p.labelFactor * Math.sin(angleSlice * i - Math.PI / 2)}
                style={{ fontSize: "11px" }}>
                {getToString(d.skill)}
              </text>
            </g>
          ))}

        </g>

        {data.map((d, i) => (
          <g key={`radarWrapper-${i}`} className="radarWrapper">
            <path
              className="radarArea"
              fill="url(#myGradient)"
              fillOpacity={hover == null ? (d.filled ? 1 : 0)  : hover == d ? 0.7 : 0}
              d={radarLine(d.skills)!}
              onMouseOver={(e) => setHover(d)}
              onMouseOut={() => setHover(null)}
            />
            <path
              className="radarStroke"
              d={radarLine(d.skills)!}
              style={{
                strokeWidth: `${p.strokeWidth}px`,
                stroke: d.color,
                fill: "none",
                filter: "url(#glow)"
              }}
            />
            {d.skills.map((point, j) => (
              point.value &&
              <circle
                key={`radarCircle-${i}-${j}`}
                className="radarCircle"
                r={p.dotRadius}
                cx={getRScaleValue(point) * Math.cos(angleSlice * j - Math.PI / 2)}
                cy={getRScaleValue(point) * Math.sin(angleSlice * j - Math.PI / 2)}
                  style={{
                    fill: gradient.getCachedColor(point.value / (point.skill.model as SkillLiteModel).numLevels).toString(),
                  fillOpacity: 0.8
                }}
                >
                </circle>
            ))}
            <title>
              {getToString(d.label)}
            </title>
          </g>
        ))}

      </g>
    </svg>
  );

}//RadarChart

export const gradient: Gradient = new Gradient([
  { value: 0, color: Color.parse("#75a1ff") },
  { value: 1, color: Color.parse("#1c4191") },
]);
