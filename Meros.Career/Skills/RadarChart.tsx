
import React from 'react';
import * as d3 from 'd3';
import { CareerPathLevelEntity, SkillEntity, UserSkillEntity } from '../Meros.Career';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { getToString, Lite } from '@framework/Signum.Entities';


export interface UserSkillPack {
  label: Lite<UserEntity> | Lite<CareerPathLevelEntity>;
  color?: string;
  skills: SkillValue[];
}

export interface SkillValue {
  skill: Lite<SkillEntity>;
  value: number | null;
}

interface RadarChartProps {
  allSkills: Lite<SkillEntity>[];
  data: UserSkillPack[];
  w?: number;                // Width of the circle
  h?: number;                // Height of the circle
  margin?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };           // The margins of the SVG
  levels?: number;           // How many levels or inner circles should there be drawn
  maxValue?: number;         // What is the value that the biggest circle will represent
  labelFactor?: number;      // How much farther than the radius of the outer circle should the labels be placed
  wrapWidth?: number;        // The number of pixels after which a label needs to be given a new line
  opacityArea?: number;      // The opacity of the area of the blob
  dotRadius?: number;        // The size of the colored circles of each blob
  opacityCircles?: number;   // The opacity of the circles of each blob
  strokeWidth?: number;      // The width of the stroke around each blob
  roundStrokes?: boolean;    // If true the area and stroke will follow a round path (cardinal-closed)
  colorScheme?: string[]; // Color function
} 

export function RadarChart({ data, ...props }: RadarChartProps): React.JSX.Element {

  const cfg = Object.assign({}, {
    w: 600,				//Width of the circle
    h: 600,				//Height of the circle
    margin: { top: 60, right: 60, bottom: 60, left: 60 }, //The margins of the SVG
    levels: 3,				//How many levels or inner circles should there be drawn
    maxValue: 0, 			//What is the value that the biggest circle will represent
    labelFactor: 1.25, 	//How much farther than the radius of the outer circle should the labels be placed
    wrapWidth: 60, 		//The number of pixels after which a label needs to be given a new line
    opacityArea: 0.35, 	//The opacity of the area of the blob
    dotRadius: 4, 			//The size of the colored circles of each blog
    opacityCircles: 0.1, 	//The opacity of the circles of each blob
    strokeWidth: 2, 		//The width of the stroke around each blob
    roundStrokes: false,	//If true the area and stroke will follow a round path (cardinal-closed)
    colorScheme: d3.schemeCategory10	//Color function
  }, props);

  var color = d3.scaleOrdinal(cfg.colorScheme);

  //If the supplied maxValue is smaller than the actual one, replace by the max in the data
  const maxValue = Math.max(cfg.maxValue, data.max(a => a.skills.max(a => a.value)) ?? 0);

  const allAxis = cfg.allSkills ?? data.flatMap(a => a.skills.map(sk => sk.skill)).distinctBy(a => a.id?.toString()!);

  const total = allAxis.length;
  const radius = Math.min(cfg.w / 2, cfg.h / 2); 	//Radius of the outermost circle
  const angleSlice = Math.PI * 2 / total;		//The width in radians of each "slice"

  //Scale for the radius
  const rScale = d3.scaleLinear()
    .range([0, radius])
    .domain([0, maxValue]);


  var radarLine = d3.lineRadial<SkillValue>()
    .curve(cfg.roundStrokes ? d3.curveLinearClosed : d3.curveCardinalClosed)
    .radius(d => rScale(d.value ?? 0))
    .angle((d, i) => i * angleSlice);
    
  const [hover, setHover] = React.useState<UserSkillPack | null>(null);

  return (
    <svg
      width={cfg.w + cfg.margin.left + cfg.margin.right}
      height={cfg.h + cfg.margin.top + cfg.margin.bottom}
      className={`radar`}
    >
      <g transform={`translate(${cfg.w / 2 + cfg.margin.left}, ${cfg.h / 2 + cfg.margin.top})`}>
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g className="axisWrapper">
          {d3.range(1, (cfg.levels + 1)).reverse().map((d, i) => (
            <circle
              key={`level-${i}`}
              className="gridCircle"
              r={radius / cfg.levels * d}
              style={{
                fill: "#CDCDCD",
                stroke: "#CDCDCD",
                fillOpacity: cfg.opacityCircles,
                filter: "url(#glow)"
              }}
            />
          ))}
          {d3.range(1, (cfg.levels + 1)).reverse().map((d, i) => (
            <text
              key={`label-${i}`}
              className="axisLabel"
              x={4}
              y={-d * radius / cfg.levels}
              dy="0.4em"
              style={{ fontSize: "10px", fill: "#737373" }}
            >
              {cfg.levels - i}
            </text>
          ))}
          {allAxis.map((d, i) => (
            <g key={`axis-${i}`} className="axis">
              <line
                x1={0}
                y1={0}
                x2={rScale(maxValue * 1.1) * Math.cos(angleSlice * i - Math.PI / 2)}
                y2={rScale(maxValue * 1.1) * Math.sin(angleSlice * i - Math.PI / 2)}
                className="line"
                style={{ stroke: "white", strokeWidth: "2px" }}
              />
              <text
                className="legend"
                textAnchor="middle"
                dy="0.35em"
                x={rScale(maxValue * cfg.labelFactor) * Math.cos(angleSlice * i - Math.PI / 2)}
                y={rScale(maxValue * cfg.labelFactor) * Math.sin(angleSlice * i - Math.PI / 2)}
                style={{ fontSize: "11px" }}
              >
                {getToString(d)}
              </text>
            </g>
          ))}
        </g>

        {data.map((d, i) => (
          <g key={`radarWrapper-${i}`} className="radarWrapper">
            <path
              className="radarArea"
              fill={d.color ?? color(i.toString())}
              fillOpacity={hover == null ? cfg.opacityArea : hover == d ? 0.7 : 0.1}
              d={radarLine(d.skills)!}
              onMouseOver={(e) => setHover(d)}
              onMouseOut={() => setHover(null)}
            />
            <path
              className="radarStroke"
              d={radarLine(d.skills)!}
              style={{
                strokeWidth: `${cfg.strokeWidth}px`,
                stroke: d.color ?? color(i.toString()),
                fill: "none",
                filter: "url(#glow)"
              }}
            />
            {d.skills.map((point, j) => (
              point.value && 
              <circle
                key={`radarCircle-${i}-${j}`}
                className="radarCircle"
                r={cfg.dotRadius}
                cx={rScale(point.value) * Math.cos(angleSlice * j - Math.PI / 2)}
                cy={rScale(point.value) * Math.sin(angleSlice * j - Math.PI / 2)}
                style={{
                  fill: d.color ?? color(i.toString()!),
                  fillOpacity: 0.8
                }}
              />
            ))}
          </g>
        ))}

      </g>
    </svg>
  );

}//RadarChart
