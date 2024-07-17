import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable } from '@framework/Lines'
import { CareerPathLevelEntity, SkillEntity } from '../Meros.Career';
import { useForceUpdate } from '@framework/Hooks';
import { StarLevelLine } from '../Skills/StarLevel';

export default function CareerPathLevel(p: { ctx: TypeContext<CareerPathLevelEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });

  const forceUpdate = useForceUpdate();

  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.careerPath)} readOnly={!p.ctx.value.isNew} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.salaryRange)} readOnly={!p.ctx.value.isNew} />
        </div>
      </div>

      <EntityTable ctx={ctx.subCtx(s => s.skillLevels)} columns={[
        {
          property: a => a.skill,
          template: ctx => <EntityCombo ctx={ctx.subCtx(a => a.skill)} onChange={forceUpdate}
            findOptions={{
              queryName: SkillEntity,
              filterOptions: [{ token: SkillEntity.token(a => a.entity.group.isGeneral), value: false }]
            }} />
        },
        { property: a => a.level, template: ctx => ctx.value.skill &&  <StarLevelLine ctx={ctx.subCtx(a => a.level)} skill={ctx.value.skill} /> },
      ]} />
    </div>
  );
}
