import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable } from '@framework/Lines'
import { CareerPathRangeEntity, SkillEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SkillDegreeLine } from '../Skills/SkillDegree';

export default function CareerPathRange(p: { ctx: TypeContext<CareerPathRangeEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.careerPath)} readOnly={!p.ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(s => s.salaryRange)} view />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(s => s.skillDegrees)} columns={[
        {
          headerHtmlAttributes: { style: { width : "25%" }},
          property: a => a.skill,
          template: ctx => <EntityCombo ctx={ctx.subCtx(a => a.skill)} onChange={forceUpdate}
            findOptions={{
              queryName: SkillEntity,
              filterOptions: [{ token: SkillEntity.token(a => a.entity.isGeneral), value: false }]
            }} />
        },
        {
          property: a => a.degree,
          headerHtmlAttributes: { style: { width: "75%" } },
          template: ctx => ctx.value.skill && <SkillDegreeLine ctx={ctx.subCtx(a => a.degree)} skill={ctx.value.skill} />
        },
      ]} />
    </div>
  );
}
