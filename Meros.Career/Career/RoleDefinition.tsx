import * as React from 'react'
import { EntityCombo, TypeContext, AutoLine, EntityTable, EntityRepeater } from '@framework/Lines'
import { RoleAssignmentEntity, RoleDefinitionEntity } from '../Meros.Career';
import { SearchControl, SearchValueLine } from '@framework/Search';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { SimpleHtmlEditor } from './SalaryRange';

export default function RoleDefinition(p: { ctx: TypeContext<RoleDefinitionEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  var ctxB = p.ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>

      <AutoLine ctx={ctxB.subCtx(s => s.name)} />
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.type)} />
          <AutoLine ctx={ctx.subCtx(s => s.scope)} />
          {ctx.value.isNew || <SearchValueLine ctx={ctx} findOptions={{
            queryName: RoleAssignmentEntity,
            filterOptions: [{ token: RoleAssignmentEntity.token(a => a.role), value: ctx.value }]
          }} />}
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(s => s.maxHours)} />
          <AutoLine ctx={ctx.subCtx(s => s.assignmentDuration)} />
        </div>
      </div>

      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.description)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.tasks)} />
      <SimpleHtmlEditor ctx={ctxB.subCtx(s => s.requirements)} />

    
    </div>
  );
}

