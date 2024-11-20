import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, EntityLine } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getMixin } from '@framework/Signum.Entities';
import { DocumentQMEntity, DocumentQMOperation, ISO9001SettingsEmbedded, ISOReportEntity, ProjectIsoMixin } from '../Meros.ISO';
import { EntityOperationContext } from '@framework/Operations';
import { EntityOperations, OperationButton } from '@framework/Operations/EntityOperations';
import { useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';

export default function OrderProjectIso(p: { ctx: TypeContext<OrderProjectEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  const isoMixin = getMixin(ctx.value, ProjectIsoMixin);
  const isoType = isoMixin.iSO9001Settings?.iSO9001ProjectType;
  const eocCreateIsoDocuments = EntityOperationContext.fromTypeContext(ctx, DocumentQMOperation.CreateISODocuments);

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(ProjectIsoMixin).subCtx(p => p.iSO9001Settings)} avoidFieldSet
        getComponent={ectx => <div className="row">
          <div className="col-sm-6">
            <AutoLine ctx={ectx.subCtx(i => i.isAgile)} />
            <AutoLine ctx={ectx.subCtx(i => i.hasMoreThanTwoMembers)} />
            <AutoLine ctx={ectx.subCtx(i => i.isMoreThan40KService)} />
            <AutoLine ctx={ectx.subCtx(i => i.projectInExteranlResponsibility)} onChange={forceUpdate} />
            <AutoLine ctx={ectx.subCtx(i => i.responsiblePerson)} mandatory={ectx.value.projectInExteranlResponsibility} />
          </div>
          <div className="col-sm-6">
            <AutoLine ctx={ectx.subCtx(i => i.iSO9001ProjectType)} readOnly />
            <EntityLine ctx={ectx.subCtx(i => i.iSOReportCreator)} />
            {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
              includeDefaultFilters: false,
              queryName: DocumentQMEntity,
              filterOptions: [{ token: DocumentQMEntity.token(d => d.project), value: ctx.value }]
            }} />}
            {eocCreateIsoDocuments && <OperationButton eoc={eocCreateIsoDocuments} size="sm" disabled={isoType != 'ISO9001UseBFP' && isoType != 'ISO9001UseSEF'} />}
          </div>
        </div>}
      />
      {!ctx.value.isNew && <SearchControl
        create={false}
        findOptions={{
          queryName: ISOReportEntity,
          filterOptions: [
            { token: ISOReportEntity.token(a => a.project), value: ctx.value },
          ],
        }}
      />}
    </div>
  );
}
