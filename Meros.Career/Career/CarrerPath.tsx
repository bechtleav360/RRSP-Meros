import * as React from 'react'
import { AutoLine, EntityCombo, EntityLine, EntityStrip, TypeContext } from '@framework/Lines'
import { CareerPathEntity, CareerPathOperation, OrganizationalUnitEntity, PositionEntity, PracticeEntity, SkillEntity, SkillLiteModel, UserCareerMixin, UserSkillEntity } from '../Meros.Career';
import { ColumnOption, SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { useForceUpdate } from '@framework/Hooks';
import { OperationButton } from '@framework/Operations/EntityOperations';
import { EntityOperationContext } from '@framework/Operations';


export default function CarrerPath(p: { ctx: TypeContext<CareerPathEntity>; }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();
  return (
    <div>

      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.name)} />
        </div>
        <div className="col-sm-6">
          <EntityCombo ctx={ctx.subCtx(s => s.organizationalUnit)} onChange={() => {
            ctx.value.relatedToPractice = null;
            forceUpdate();
          }} />
          <EntityCombo ctx={ctx.subCtx(s => s.relatedToPractice)} findOptions={{
            queryName: PracticeEntity,
            filterOptions: [{ token: PracticeEntity.token(a => a.organizationalUnit), value: ctx.value.organizationalUnit }]
          }} />
        </div>
      </div>

      <EntityStrip ctx={ctx.subCtx(s => s.specificSkills)} labelColumns={2} onChange={forceUpdate} />

      {ctx.value.isNew || <SearchControl showTitle="display-6"
        extraButtons={sc => [{
          order: -1,
          button: <OperationButton eoc={EntityOperationContext.fromTypeContext(p.ctx, CareerPathOperation.RegeneratePositions)}
            onOperationClick={async eoc => { await eoc.click(); sc.doSearchPage1(); }} />
        }]}
        findOptions={{
          queryName: PositionEntity,
          filterOptions: [{
            token: PositionEntity.token(a => a.careerPath),
            value: ctx.value,
          }],
          orderOptions: [{
            token: PositionEntity.token(a => a.salaryRange),
            orderType: "Ascending",
          }],
          columnOptionsMode: "Add",
          columnOptions: ctx.value.specificSkills.map(s =>
            ({
              token: "Entity.Skill[" + (s.element.model as SkillLiteModel).name + "]",
              displayName: (s.element.model as SkillLiteModel).name
            }) as ColumnOption)
        }} />}

      {ctx.value.isNew || <SearchControl showTitle="display-6"
        findOptions={{
          queryName: UserEntity,
          filterOptions: [{
            token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.carrerPath),
            value: ctx.value,
          }],
          columnOptionsMode: "ReplaceAll",
          columnOptions: [
            { token: UserEntity.token(a => a.id) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.firstName) },
            { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.lastName) },
            ...ctx.value.specificSkills.map(s => ({
              token: "Entity.Skill[" + (s.element.model as SkillLiteModel).name + "]",
              displayName: (s.element.model as SkillLiteModel).name
            }) as ColumnOption)
          ]
        }} />}
    </div>
  );
}
