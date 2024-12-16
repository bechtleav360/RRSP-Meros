import * as React from 'react'
import { FormGroup, AutoLine, EntityLine, EntityCombo, EntityDetail, EntityRepeater, EntityTabRepeater, EntityTable, EntityAccordion, Binding } from '@framework/Lines'
import { SubTokensOptions } from '@framework/FindOptions'
import { TypeContext } from '@framework/TypeContext'
import { useForceUpdate, useUpdatedRef } from '@framework/Hooks'
import { QueryEntity } from '@framework/Signum.Basics'
import { EmailTemplateMessageComponent } from '@extensions/Signum.Mailing/Templates/EmailTemplate'
import { SearchValue, SearchValueLine } from '@framework/Search'
import { EmailTemplateEntity, EmailTemplateMessageEmbedded } from '@extensions/Signum.Mailing/Signum.Mailing.Templates'
import { ProjectEntity } from '../../Meros.Project/Meros.Project'
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders'
import { OrderProjectIsoMixin } from '../Meros.ISO'

export default function CommunicationLetterSimpleEmailTemplate(p: { ctx: TypeContext<EmailTemplateEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  const ctx = p.ctx;

  return (
    <div>
      <AutoLine ctx={ctx.subCtx(a => a.name)} />
      {!ctx.value.isNew && <SearchValueLine ctx={ctx} findOptions={{
        queryName: OrderProjectEntity,
        filterOptions: [{ token: OrderProjectEntity.token(a => a.entity).mixin(OrderProjectIsoMixin).append(p => p.communicationLetterEmailTemplate), value: ctx.value }]
      }} />}

      <div className="sf-email-replacements-container">
        <EntityTabRepeater ctx={ctx.subCtx(a => a.messages)} onChange={() => forceUpdate()} getComponent={(ec: TypeContext<EmailTemplateMessageEmbedded>) =>
          <EmailTemplateMessageComponent ctx={ec} queryKey={ctx.value.query!.key!} messageFormat={'HtmlSimple'} invalidate={() => forceUpdate()} />} />
      </div>
    </div>
  );
}


