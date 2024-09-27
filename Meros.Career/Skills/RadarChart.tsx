
import React from 'react';
import * as d3 from 'd3';
import { CareerPathRangeEntity, SkillEntity, SkillLiteModel, UserSkillEntity } from '../Meros.Career';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { getToString, Lite } from '@framework/Signum.Entities';
import { useAllSkills, gradient, getSkillName } from './SkillDegree';


export interface UserSkillPack {
  label: Lite<UserEntity> | Lite<CareerPathRangeEntity>;
  subLabel?: string | null;
  color?: string;
  skills: SkillValue[];
  filled?: boolean;
}

export interface SkillValue {
  skill: Lite<SkillEntity>;
  value: number | null;
}

interface RadarChartProps {
  skills: Lite<SkillEntity>[];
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
    opacityArea: 0.35, 	//The opacity of the area of the blob
    dotRadius: 4, 			//The size of the colored circles of each blog
    opacityBackground: 0.05, 	//The opacity of the circles of each blob
    strokeWidth: 1, 		//The width of the stroke around each blob
    roundStrokes: false,	//If true the area and stroke will follow a round path (cardinal-closed)
    colorScheme: d3.schemeCategory10	//Color function
  }, props);
  
  const total = p.skills.length;
  const radius = Math.min(p.w / 2, p.h / 2); 	//Radius of the outermost circle
  const angleSlice = Math.PI * 2 / total;		//The width in radians of each "slice"


  const allSkills = useAllSkills();
  const [hover, setHover] = React.useState<UserSkillPack | null>(null);

  if (allSkills == null)
    return null;

  //Scale for the radius
  const rScale = p.skills.map(s => getSkillName(s)).toObject(name => name, name => d3.scaleLinear()
    .range([radius * p.centerMargin, radius])
    .domain([0, allSkills.get(name)!.numDegrees])
  );


  function getRScaleValue(sv: SkillValue) {
    return rScale[getSkillName(sv.skill)!](sv.value ?? 0);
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
              <stop offset="0%" stopColor="rgb(94 50 196)" />
              {/*<stop offset={((p.centerMargin / 2) * 100).toFixed(2) + "%"} stopColor="white" />*/}
              {gradient.list.map(a => <stop key={a.value} offset={(100 * (p.centerMargin + (a.value * (1 - p.centerMargin)))).toFixed(2) + "%"} stopColor={a.color.toString()} />)}
     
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
                {(d.model as SkillLiteModel).name}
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
                  fill: gradient.getCachedColor(point.value / allSkills.get(getSkillName(point.skill)!)!.numDegrees).toString(),
                  fillOpacity: 0.8
                }}
                >
                </circle>
            ))}
            <title>{getToString(d.label)} {d.subLabel}</title>
          </g>
        ))}

      </g>
    </svg>
  );

}//RadarChart
