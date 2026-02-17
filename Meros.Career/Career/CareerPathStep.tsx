import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable } from '@framework/Lines'
import { CareerPathStepEntity, CareerSpecializationEntity, SkillEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { SkillLevelLine } from '../Skills/SkillLevel';
import { Finder } from '@framework/Finder';

export default function CareerPathStep(p: { ctx: TypeContext<CareerPathStepEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4, formGroupStyle: "Basic" });

  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-8">
          <AutoLine ctx={ctx.subCtx(s => s.career)} readOnly={!p.ctx.value.isNew} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(s => s.step)} />
        </div>
      </div>

      {ctx.value.career && <EntityTable ctx={ctx.subCtx(s => s.skillLevels)} columns={[
        {
          headerHtmlAttributes: { style: { width: "25%" } },
          property: a => a.skill,
          template: ctxSL => <EntityCombo ctx={ctxSL.subCtx(a => a.skill)} view onChange={forceUpdate}
            findOptions={{
              queryName: SkillEntity,
              filterOptions: [
                CareerSpecializationEntity.isLite(ctx.value.career) ?
                  { token: SkillEntity.token(a => a.entity).expression<CareerSpecializationEntity[]>("CareerSpecializations").any(), value: ctx.value.career } : 
                  CareerPathStepEntity.isLite(ctx.value.career) ?
                    { token: SkillEntity.token(a => a.entity).expression<CareerPathStepEntity[]>("CareerPaths").any(), value: ctx.value.career } : 
                    null
              ]
            }} />
        },

        {
          property: a => a.level,
          headerHtmlAttributes: { style: { width: "75%" } },
          template: ctx => ctx.value.skill && <SkillLevelLine ctx={ctx.subCtx(a => a.level)} skill={ctx.value.skill} />
        },
      ]} />
      }
    </div>
  );
}
