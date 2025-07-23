import * as React from 'react'
import { TypeContext, EntityDetail, AutoLine, EntityLine, EntityStrip } from '@framework/Lines'
import { SearchControl, SearchValueLine } from '@framework/Search'
import { ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getMixin, getToString, newMListElement } from '@framework/Signum.Entities';
import { CommunicationLetterEntity, DocumentQMEntity, DocumentQMOperation, ISO9001SettingsEmbedded, ISOReportEntity, OrderProjectIsoMixin} from '../Meros.ISO';
import { EntityOperationContext } from '@framework/Operations';
import { EntityOperations, OperationButton } from '@framework/Operations/EntityOperations';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { EmailTemplateEntity, EmailTemplateMessageEmbedded } from '../../../Framework/Extensions/Signum.Mailing/Signum.Mailing.Templates';
import { Finder } from '@framework/Finder'
import { EmailModelEntity } from '../../../Framework/Extensions/Signum.Mailing/Signum.Mailing';
import { QueryEntity } from '../../../Framework/Signum/React/Signum.Basics';
import { MailingClient } from '@extensions/Signum.Mailing/MailingClient'
import CommunicationLetterSimpleEmailTemplate from './CommunicationLetterSimpleEmailTemplate';

export default function OrderProjectIso(p: { ctx: TypeContext<OrderProjectEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx;
  const isoMixin = getMixin(ctx.value, OrderProjectIsoMixin);
  const isoType = isoMixin.iSO9001Settings?.iSO9001ProjectType;
  const eocCreateIsoDocuments = EntityOperationContext.fromTypeContext(ctx, DocumentQMOperation.CreateISODocuments);
  var defaultCulture = useAPI(signal => MailingClient.API.getDefaultCulture(), []);

  return (
    <div>
      <EntityDetail ctx={ctx.subCtx(OrderProjectIsoMixin).subCtx(p => p.iSO9001Settings)} avoidFieldSet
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
            <EntityStrip ctx={ectx.subCtx(i => i.isoReportCreators)} />
            {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
              includeDefaultFilters: false,
              queryName: DocumentQMEntity,
              filterOptions: [{ token: DocumentQMEntity.token(d => d.source), value: ctx.value }]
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
            { token: ISOReportEntity.token(a => a.orderProject), value: ctx.value },
          ],
        }}
      />}
      <div className='mt-3 col-6'>
        <EntityLine
          ctx={ctx.subCtx(OrderProjectIsoMixin).subCtx(a => a.communicationLetterEmailTemplate, { formGroupStyle: 'Basic' })}
          findOptions={{
            queryName: EmailTemplateEntity,
            filterOptions: [{ token: EmailTemplateEntity.token(et => et.entity.query!.key), value: "CommunicationLetter" }]
          }}
          create={true}
          onCreate={async () => {
            var models = await Finder.fetchEntities({
              queryName: EmailModelEntity,
              filterOptions: [{ token: EmailModelEntity.token(em => em.fullClassName), value: "Meros.ISO.CommunicationLetterEmailModel" }]
            });

            var queries = await Finder.fetchEntities({
              queryName: QueryEntity,
              filterOptions: [{ token: QueryEntity.token(q => q.key), value: "CommunicationLetter" }]
            });

            return Promise.resolve(EmailTemplateEntity.New({
              name: `Communication Letter Template for ${getToString(ctx.value)}`,
              model: models.first(),
              query: queries.first(),
              disableAuthorization: true,
              messageFormat: 'HtmlSimple',
              editableMessage: true,
              messages: [newMListElement(EmailTemplateMessageEmbedded.New({ cultureInfo: defaultCulture }))]
            }))
          }}
          getComponent={(etctx: TypeContext<EmailTemplateEntity>) => <CommunicationLetterSimpleEmailTemplate ctx={etctx} />} />
      </div>
    </div>
  );
}
