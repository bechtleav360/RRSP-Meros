import React from 'react'
import { RouteObject } from 'react-router'
import { DateTime } from 'luxon'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, ContextualOperationSettings, EntityOperationSettings } from '@framework/Operations'
import { Constructor } from '@framework/Constructor'
import { Finder } from '@framework/Finder'
import { QuickLinkClient, QuickLinkAction } from '@framework/QuickLinkClient';
import {
  BillingDocumentEntity, BillingDocumentFileEntity, BillingDocumentMessage, BillingDocumentOperation, BillingDocumentState, DelimitationDocumentEntity, DelimitationDocumentOperation, DelimitationLineEntity,
  OrderDocumentMixin,
  OrderTemplateMixin,
  ResourceLedgerEntity, ResourceLedgerMoveHourModel, ResourceLedgerOperation
} from './Meros.WorkLogs.Documents';
import { Lite, Entity, SearchMessage, toLite } from '@framework/Signum.Entities';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { BillingQuery, CustomerMixin, WorkLogEntity } from '../Meros.WorkLogs';
import { ajaxPostRaw, saveFile } from '@framework/Services';
import AutoLineModal from '@framework/AutoLineModal';
import { ExternalBillableConceptEntity, OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders'
import { CustomerEntity } from '../../Meros.Project/Customers/Meros.Project.Customers'
import { EntityCombo, EntityLine, TextAreaLine } from '@framework/Lines'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'

export namespace DocumentsClient {
  
  export function start(): void {
    Navigator.addSettings(new EntitySettings(BillingDocumentEntity, t => import('./Templates/BillingDocument'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(ResourceLedgerEntity, t => import('./Templates/ResourceLedger'),));
    Navigator.addSettings(new EntitySettings(ResourceLedgerMoveHourModel, t => import('./Templates/ResourceLedgerMoveHour'),));
    Navigator.addSettings(new EntitySettings(DelimitationDocumentEntity, t => import('./Templates/DelimitationDocument'), { isCreable: 'Never' }));
    Navigator.addSettings(new EntitySettings(DelimitationLineEntity, t => import('../Documents/Templates/DelimitationLine'), { modalSize: "md" }));
  
    Navigator.getSettings(CustomerEntity)?.overrideView(rep => {
      rep.insertAfterLine(c => c.fromSystemHouse, ctx => [<EntityLine ctx={ctx.subCtx(CustomerMixin).subCtx(w => w.bannedWordsInComments)} />]);
    });
  
    Navigator.getSettings(OrderProjectEntity)?.overrideView(rep => {
      var ctx = rep.ctx;
      if (WordTemplateEntity.tryTypeInfo() != null)
        rep.replaceElement(a => a.props.id == "WordTemplateReplacer", d => [<EntityCombo ctx={ctx.subCtx(OrderDocumentMixin).subCtx(b => b.wordTemplate)} view labelColumns={4}
          findOptions={{
            queryName: WordTemplateEntity,
            filterOptions: [{ token: WordTemplateEntity.token(a => a.query!.key), value: BillingDocumentFileEntity.typeName }]
          }}
        />]);
    });
  
    Constructor.registerConstructor(ResourceLedgerEntity, async props => {
      var billingDocument = props?.billingDocument ?? await Finder.find({
        queryName: BillingDocumentEntity,
        filterOptions: [{ token: BillingDocumentEntity.token(a => a.state), value: BillingDocumentState.value("Draft") }]
      });
      if (billingDocument == null)
        return undefined;
  
      var user = await Finder.find(UserEntity);
  
      return await Operations.API.constructFromLite(billingDocument!, ResourceLedgerOperation.CreateResourceLedgerFromBillingDocument, user);
    });
  
    QuickLinkClient.registerQuickLink(BillingDocumentEntity, new QuickLinkAction("combinePDFs", () => BillingDocumentMessage.GenerateAndCombinePDFs.niceToString(),
      (ctx, e) => {
        API.combinedPDFs(ctx.lites)
          .then(() => ctx.contextualContext?.markRows({}))
      }, {
      icon: "file-pdf",
      iconColor: "#7D3C98",
      allowsMultiple: true
    }));
  
    Operations.addSettings(new ContextualOperationSettings(BillingDocumentOperation.CreateBillingDocument, {
      isVisible: coc => coc.context.queryDescription.queryKey == WorkLogEntity.typeName,
      icon: "file-invoice-dollar",
      onClick: coc => {
        var creationDate = DateTime.local().toISO()!;
        return Operations.API.constructFromMany(coc.context.lites, coc.operationInfo.key, creationDate)
          .then((pack => {
            Operations.notifySuccess();
            if (pack)
              return Navigator.createNavigateOrTab(pack, coc.event!)
                .then(() => coc.context.markRows({}));
            else
              Finder.explore({
                queryName: BillingDocumentEntity,
                filterOptions: [
                  { token: BillingDocumentEntity.token(a => a.entity.creationDate), value: creationDate }
                ]
              })
                .then(() => coc.context.markRows({}));
          }));
      }
    }));
  
    Operations.addSettings(new ContextualOperationSettings(DelimitationDocumentOperation.CreateDelimitaionDocument, {
      isVisible: coc => coc.context.queryDescription.queryKey == BillingQuery.BillableWorkLogDelimitation.name,
      icon: "file-invoice",
      onClick: coc => {
        var creationDate = DateTime.local().toISO()!;
        return Operations.API.constructFromMany(coc.context.lites, coc.operationInfo.key, creationDate)
          .then((pack => {
            Operations.notifySuccess();
            if (pack)
              return Navigator.createNavigateOrTab(pack, coc.event!)
                .then(() => coc.context.markRows({}));
            else
              Finder.explore({
                queryName: DelimitationDocumentEntity,
                filterOptions: [
                  { token: DelimitationDocumentEntity.token(a => a.entity.generatedOn), value: creationDate }
                ]
              })
                .then(() => coc.context.markRows({}));
          }));
      }
    }));
  
    function askRemarks() {
      return AutoLineModal.show({
        type: { name: "string" },
        customComponent: props => <TextAreaLine {...props} />,
        message: "Any special remarks?",
        title: "Email Remarks",
        initialValue: ""
      }) as Promise<string | null>;
    }
  
    Operations.addSettings(
      new EntityOperationSettings(BillingDocumentOperation.Generate, {
        hideOnCanExecute: true,
        color: "warning",
        icon: "gear"
      }),
      new EntityOperationSettings(BillingDocumentOperation.Rollback, {
        hideOnCanExecute: true,
        color: "warning",
        icon: "arrow-rotate-left"
      }),
      new EntityOperationSettings(BillingDocumentOperation.RequestSignature, {
        hideOnCanExecute: true,
        color: "info",
        icon: "paper-plane",
        commonOnClick: eoc => askRemarks().then(r => r == null ? undefined : eoc.defaultClick(r)),
        contextualFromMany: { onClick: coc => askRemarks().then(r => r == null ? undefined : coc.defaultClick(r)) },
      }),
      new EntityOperationSettings(BillingDocumentOperation.Sign, {
        hideOnCanExecute: true,
        color: "info",
        icon: "user-check",
      }),
      new EntityOperationSettings(BillingDocumentOperation.SendToAccounting, {
        hideOnCanExecute: true,
        color: "success",
        icon: "comment-dollar"
      }),
      new EntityOperationSettings(DelimitationDocumentOperation.Generate, {
        hideOnCanExecute: true,
        color: "warning",
        icon: "gear"
      }),
      new EntityOperationSettings(DelimitationDocumentOperation.Send, {
        hideOnCanExecute: true,
        color: "success",
        icon: "comment-dollar"
      }),
      new EntityOperationSettings(DelimitationDocumentOperation.Rollback, {
        hideOnCanExecute: true,
        color: "warning",
        icon: "arrow-rotate-left"
      }),
  
      new EntityOperationSettings(ResourceLedgerOperation.Send, {
        isVisible: a => false
      }),
  
      new EntityOperationSettings(ResourceLedgerOperation.Rollback, {
        isVisible: a => false
      }),
  
      new EntityOperationSettings(ResourceLedgerOperation.MoveHours, {
        hideOnCanExecute: true,
        onClick: eoc => Navigator.view(ResourceLedgerMoveHourModel.New({ sourceResourceLedger: eoc.entity }), { modalSize: "md" })
          .then(model => {
            if (!model)
              return undefined;
  
            return Operations.API.executeEntity(eoc.entity, ResourceLedgerOperation.MoveHours, model)
              .then((pack => {
  
                if (pack.entity.totalHours == 0) {
                  return Operations.API.deleteLite(toLite(pack.entity), ResourceLedgerOperation.Delete)
                    .then(() => {
                      eoc.frame.onClose();
                      Operations.notifySuccess();
                    });
                } else {
  
                  eoc.frame.onReload(pack);
  
                  Operations.notifySuccess();
                }
              }));
          }),
        contextual: {
          onClick: coc =>
  
            Navigator.API.fetch(coc.context.lites[0])
              .then(entity =>
                Navigator.view(ResourceLedgerMoveHourModel.New({ sourceResourceLedger: entity }), { modalSize: "md" })
                  .then(model => {
                    if (!model)
                      return undefined;
  
                    return Operations.API.executeEntity(entity, ResourceLedgerOperation.MoveHours, model)
                      .then((pack => {
  
                        if (pack.entity.totalHours == 0) {
                          return Operations.API.deleteLite(toLite(pack.entity), ResourceLedgerOperation.Delete)
                            .then(() => {
  
                              coc.context.markRows({});
                              Operations.notifySuccess();
                            });
                        } else {
  
                          coc.context.markRows({});
                          Operations.notifySuccess();
                        }
                      }));
                  })
              ),
        },
        color: "warning",
        icon: "copy"
      }),
    );
  
    Finder.registerPropertyFormatter(WordTemplateEntity.tryMixinPropertyRoute(OrderTemplateMixin, ot => ot.accountingKeyword),
      new Finder.CellFormatter((a, ctx, cp) => {
        if (a == null)
          return a;

        var colorToken = cp.column.token!.fullKey.before("AccountingKeyword") + "ColorForBilling";
  
        var index = ctx.columns.indexOf(colorToken);
  
        if (index == -1)
          return a;
  
        return <div style={{
          backgroundColor: ctx.row.columns[index],
          margin: "-10px",
          padding: "4px 8px",
        }}>{a}</div >;
  
      }, false)); 

    Finder.addSettings({
      queryName: BillingDocumentEntity,
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.ToString", operation: "Contains" },
            { token: "Entity.Id", operation: "EqualTo" },
          ]
        },
        {
          token: BillingDocumentEntity.token(bd => bd.order),
          pinned: { row: 0, column: 1, active: "WhenHasValue" }
        },
        {
          token: BillingDocumentEntity.token(bd => bd.order.entity?.customer),
          pinned: { row: 0, column: 2, active: "WhenHasValue" }
        },
      ],

    });
  }
  
  export module API {  
    export function combinedPDFs(request: Array<Lite<BillingDocumentEntity>>): Promise<void> {
      return ajaxPostRaw({ url: "/api/combineBillingDocument" }, request)
        .then(response => saveFile(response));
    }
  }
}

