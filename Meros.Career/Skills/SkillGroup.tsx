import * as React from 'react'
import { TypeContext, AutoLine, EntityStrip } from '@framework/Lines'
import { SalaryLevelEntity, SkillEntity, SkillGroupEntity, SkillLiteModel } from '../Meros.Career';
import { ColumnOption, SearchControl } from '@framework/Search';
import { Lite } from '@framework/Signum.Entities';
import { useForceUpdate } from '@framework/Hooks';

export default function SkillGroup(p: { ctx: TypeContext<SkillGroupEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 2 });
  const forceUpdate = useForceUpdate();
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(s => s.name)} />
      <AutoLine ctx={ctx.subCtx(s => s.isGeneral)} onChange={forceUpdate} />
      <EntityStrip ctx={ctx.subCtx(s => s.skills)} find={false} autocomplete={null} create={true} onChange={forceUpdate} />

      {!ctx.value.isNew && ctx.value.isGeneral && <SearchControl showTitle="display-6"
        findOptions={{
          queryName: SalaryLevelEntity,
          orderOptions: [{
            token: SalaryLevelEntity.token(a => a.entity),
            orderType: "Ascending",
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: SalaryLevelEntity.token(a => a.id) },
            { token: SalaryLevelEntity.token(a => a.minSalary) },
            { token: SalaryLevelEntity.token(a => a.maxSalary) },

            ...(ctx.value.skills.filter(a => !a.element.isNew).map(s => ({
              token: "Entity.Skill[" + s.element.name + "]",
              displayName: s.element.name
            }) as ColumnOption)),

          ]
        }} />
      }
    </div>
  );
}
