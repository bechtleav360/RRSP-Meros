import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable } from '@framework/Lines'
import { CareerPathStepEntity, SkillEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SkillLevelLine } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';

export default function CareerPathStep(p: { ctx: TypeContext<CareerPathStepEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, formGroupStyle: "Basic" });

  const forceUpdate = useForceUpdate();

  const practice = Finder.useInDB(p.ctx.value, CareerPathStepEntity.token(a => a.entity.careerPath.entity?.relatedToPractice));

  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <AutoLine ctx={ctx.subCtx(s => s.careerPath)} readOnly={!p.ctx.value.isNew} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.step)} />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(s => s.skillLevels)} columns={[
        {
          headerHtmlAttributes: { style: { width : "25%" }},
          property: a => a.skill,
          template: ctx => <EntityCombo ctx={ctx.subCtx(a => a.skill)} view onChange={forceUpdate}
            findOptions={{
              queryName: SkillEntity,
              filterOptions: [{ token: SkillEntity.token(a => a.entity.isGeneral), value: false }]
            }} />
        },

        {
          property: a => a.level,
          headerHtmlAttributes: { style: { width: "75%" } },
          template: ctx => ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(a => a.level)} skill={ctx.value.skill} practice={practice ?? null} />
        },
      ]} />
    </div>
  );
}
