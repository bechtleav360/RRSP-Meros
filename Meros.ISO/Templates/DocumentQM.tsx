import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, ValueLine } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { EntityCheckboxList } from '@framework/Lines/EntityCheckboxList';
import { EntityLink, SearchControl } from '@framework/Search';
import { toAbsoluteUrl } from '@framework/AppContext';
import { DocumentQMCommentEntity, DocumentQMCriteriaEntity, DocumentQMEntity, DocumentQMMessage } from '../Meros.ISO';
import ProjectMemberLine from '../../Meros.Project/Templates/ProjectMemberLine';

export default function DocumentQM(p: { ctx: TypeContext<DocumentQMEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(n => n.project)} readOnly />
          <EntityLine ctx={ctx.subCtx(n => n.type)} onChange={() => {
            ctx.value.criterias.clear();
            forceUpdate();
          }} />
          <ValueLine ctx={ctx.subCtx(n => n.name)} />
          <ValueLine ctx={ctx.subCtx(n => n.version)} />
        </div>
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(n => n.contentStatus)} />
          <ProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForDelivering)} project={ctx.value.project} />
          <ProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForAcceptance)} project={ctx.value.project} />
          <ValueLine ctx={ctx.subCtx(n => n.qMStatus)} />
        </div>
      </div>
      <ValueLine ctx={ctx.subCtx(n => n.link, { labelColumns: 2 })} onChange={forceUpdate}
        helpText={ctx.value.link && <a href={toAbsoluteUrl(ctx.value.link)}>{DocumentQMMessage.OpenLink.niceToString()}</a>}

      />
      <ValueLine ctx={ctx.subCtx(n => n.description, { labelColumns: 2 })} />
      <EntityCheckboxList ctx={ctx.subCtx(d => d.criterias, { labelColumns: 2 })}        
        create
        columnCount={1}
        findOptions={{
          queryName: DocumentQMCriteriaEntity,
          filterOptions: [{ token: DocumentQMCriteriaEntity.token(c => c.documentType), value: ctx.value.type }]
        }}
        onRenderItem={e => <EntityLink lite={e.row.entity!} />} />

      {!ctx.value.isNew && <fieldset>
        <legend>{DocumentQMMessage.Comments.niceToString()}</legend>
        <SearchControl findOptions={{
          queryName: DocumentQMCommentEntity,
          filterOptions: [{ token: DocumentQMCommentEntity.token(c => c.entity.document), value: ctx.value, frozen: true }]
        }} />
      </fieldset>
      }
    </div>
  );
}
