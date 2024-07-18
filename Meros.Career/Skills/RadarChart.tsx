
import React from 'react';
import * as d3 from 'd3';
import { CareerPathLevelEntity, SkillEntity, SkillLiteModel, UserSkillEntity } from '../Meros.Career';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { getToString, Lite } from '@framework/Signum.Entities';
import { useAllSkills } from './StarLevel';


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
  levels?: number;           // How many levels or inner circles should there be drawn
  //maxValue?: number;         // What is the value that the biggest circle will represent
  labelFactor?: number;      // How much farther than the radius of the outer circle should the labels be placed
  wrapWidth?: number;        // The number of pixels after which a label needs to be given a new line
  opacityArea?: number;      // The opacity of the area of the blob
  dotRadius?: number;        // The size of the colored circles of each blob
  opacityCircles?: number;   // The opacity of the circles of each blob
  strokeWidth?: number;      // The width of the stroke around each blob
  roundStrokes?: boolean;    // If true the area and stroke will follow a round path (cardinal-closed)
  colorScheme?: string[]; // Color function
}

export function RadarChart({ data, ...props }: RadarChartProps): React.JSX.Element | null {

  const cfg = Object.assign({}, {
    w: 600,				//Width of the circle
    h: 600,				//Height of the circle
    margin: { top: 60, right: 60, bottom: 60, left: 60 }, //The margins of the SVG
    levels: 3,				//How many levels or inner circles should there be drawn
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

  const total = cfg.skills.length;
  const radius = Math.min(cfg.w / 2, cfg.h / 2); 	//Radius of the outermost circle
  const angleSlice = Math.PI * 2 / total;		//The width in radians of each "slice"


  const allSkills = useAllSkills();
  const [hover, setHover] = React.useState<UserSkillPack | null>(null);

  if (allSkills == null)
    return null;

  //Scale for the radius
  const rScale = cfg.skills.map(s => (s.model as SkillLiteModel).name).toObject(name => name, name => d3.scaleLinear()
    .range([0, radius])
    .domain([0, allSkills.get(name)!.numLevels])
  );


  function getRScaleValue(sv: SkillValue) {
    return rScale[(sv.skill.model as SkillLiteModel).name!](sv.value ?? 0);
  }

  var radarLine = d3.lineRadial<SkillValue>()
    .curve(cfg.roundStrokes ? d3.curveLinearClosed : d3.curveCardinalClosed)
    .radius(d => getRScaleValue(d))
    .angle((d, i) => i * angleSlice);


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
          {cfg.skills.map((d, i) => (
            <g key={`axis-${i}`} className="axis">
              <line
                x1={0}
                y1={0}
                x2={radius * 1.1 * Math.cos(angleSlice * i - Math.PI / 2)}
                y2={radius * 1.1 * Math.sin(angleSlice * i - Math.PI / 2)}
                className="line"
                style={{ stroke: "white", strokeWidth: "2px" }}
              />
              <text
                className="legend"
                textAnchor="middle"
                dy="0.35em"
                x={radius * cfg.labelFactor * Math.cos(angleSlice * i - Math.PI / 2)}
                y={radius * cfg.labelFactor * Math.sin(angleSlice * i - Math.PI / 2)}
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
                cx={getRScaleValue(point) * Math.cos(angleSlice * j - Math.PI / 2)}
                cy={getRScaleValue(point) * Math.sin(angleSlice * j - Math.PI / 2)}
                style={{
                  fill: d.color ?? color(i.toString()!),
                  fillOpacity: 0.8
                }}
                >
                  <title>Hi!</title>
                </circle>
            ))}
          </g>
        ))}

      </g>
    </svg>
  );

}//RadarChart
