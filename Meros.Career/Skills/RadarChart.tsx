/*
import React from 'react';
import * as d3 from 'd3';
import { SkillEntity, UserSkillEntity } from '../Meros.Career';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { Lite } from '@framework/Signum.Entities';


export interface UserSkillPack {
	user: Lite<UserEntity>;
	skills: { skill: Lite<SkillEntity>, value: number | null }[];
}

export function RadarChart(p: { users: UserSkillPack[] }) {
	const width = 600;
	const height = 600;
	const radius = Math.min(width, height) / 2;
	const angleSlice = (Math.PI * 2) / p.users.length;

	const radiusScale = d3.scaleLinear().range([0, radius]).domain([0, 1]);

	const radarLine = d3
		.lineRadial()
		.curve(d3.curveLinearClosed)
		.radius(d => radiusScale(d.value))
		.angle((d, i) => i * angleSlice);

	const pathData = radarLine(data);

	return (
		<svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
			<g transform={`translate(${width / 2}, ${height / 2})`}>
				{dimensions.map((d, i) => (
					<g key={i} className="axis" transform={`rotate(${(i * 360) / dimensions.length})`}>
						<line x1={0} y1={0} x2={0} y2={-radius} stroke="black" strokeWidth="2px" />
						<text
							x={radiusScale(1.1) * Math.cos(angleSlice * i - Math.PI / 2)}
							y={radiusScale(1.1) * Math.sin(angleSlice * i - Math.PI / 2)}
							textAnchor="middle"
							dy="0.35em"
						>
							{d}
						</text>
					</g>
				))}
				<g className="radarWrapper">
					<path d={pathData} style={{ fill: 'rgba(0, 128, 255, 0.5)', stroke: 'blue', strokeWidth: '2px' }} />
				</g>
			</g>
		</svg>
	);
};
*/
