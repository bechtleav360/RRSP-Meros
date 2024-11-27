import * as React from 'react'
import { EntityCombo, EntityLine, TypeContext, AutoLine } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { EntityCheckboxList } from '@framework/Lines/EntityCheckboxList';
import { EntityLink, SearchControl } from '@framework/Search';
import { toAbsoluteUrl } from '@framework/AppContext';
import { DocumentQMCommentEntity, DocumentTypeCriteriaEntity, DocumentQMEntity, DocumentQMMessage, DocumentQMCriteriaEntity } from '../Meros.ISO';
import ProjectMemberLine, { OrderProjectMemberLine } from '../../Meros.Project/Templates/ProjectMemberLine';
import { MultiFileLine } from '../../../Framework/Extensions/Signum.Files/Files';
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { isList } from '@framework/FindOptions';
import { ProjectEntity } from '../../Meros.Project/Meros.Project';

export default function DocumentQM(p: { ctx: TypeContext<DocumentQMEntity> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ labelColumns: 4 });
  const forceUpdate = useForceUpdate();

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(n => n.source)} />
          <EntityLine ctx={ctx.subCtx(n => n.type)} onChange={() => {
            ctx.value.criterias.clear();
            forceUpdate();
          }} />
          <AutoLine ctx={ctx.subCtx(n => n.name)} />
          <AutoLine ctx={ctx.subCtx(n => n.versionNumber)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(n => n.contentStatus)} />
          {OrderProjectEntity.isLite(ctx.value.source) && <OrderProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForDelivering)} orderProject={ctx.value.source!} />}
          {ProjectEntity.isLite(ctx.value.source) && <ProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForDelivering)} project={ctx.value.source!} />}
          {OrderProjectEntity.isLite(ctx.value.source) && <OrderProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForAcceptance)} orderProject={ctx.value.source!} />}
          {ProjectEntity.isLite(ctx.value.source) && <ProjectMemberLine ctx={ctx.subCtx(b => b.responsibleForAcceptance)} project={ctx.value.source!} />}
          <AutoLine ctx={ctx.subCtx(n => n.qMStatus)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(n => n.link, { formGroupStyle: 'Basic' })} onChange={forceUpdate}
        helpText={ctx.value.link && <a href={toAbsoluteUrl(ctx.value.link)}>{DocumentQMMessage.OpenLink.niceToString()}</a>}

      />
      <AutoLine ctx={ctx.subCtx(n => n.description, { formGroupStyle: 'Basic' })} />
      <MultiFileLine ctx={ctx.subCtx(d => d.attachments, { formGroupStyle: 'Basic' })}/>
      <EntityCheckboxList ctx={ctx.subCtx(d => d.criterias, { labelColumns: 2 })}        
        create
        columnCount={1}
        findOptions={{
          queryName: DocumentTypeCriteriaEntity,
          filterOptions: [{ token: DocumentTypeCriteriaEntity.token(c => c.documentType), value: ctx.value.type }]
        }}
        onRenderItem={e => <EntityLink lite={e.row.entity!} />} />

      {!ctx.value.isNew && <EntityCheckboxList ctx={ctx.subCtx(d => d.documentCriterias, { labelColumns: 2 })}
        create
        columnCount={1}
        findOptions={{
          queryName: DocumentQMCriteriaEntity,
          filterOptions: [{ token: DocumentQMCriteriaEntity.token(c => c.document), value: ctx.value }]
        }}
        onRenderItem={e => <EntityLink lite={e.row.entity!} />} />}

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
