import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings, ViewPromise } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { BillableUserGroupEntity, BillingRuleEntity, BillingScriptEntity } from './Meros.WorkLogs.Scripts'
import { Lite, SearchMessage, isEntity, isEntityPack, newMListElement, toLite } from '@framework/Signum.Entities'
import { LabelEntity } from '../../Meros.Tasks/Meros.Tasks'
import { ViewReplacer } from '@framework/Frames/ReactVisitor'
import { useAPI } from '@framework/Hooks'
import { SearchValueLine } from '@framework/Search'
import { OrderPositionEntity, OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders'
import SelectorModal from '@framework/SelectorModal'
import { ProjectEntity } from '../../Meros.Project/Meros.Project'

export namespace ScriptsClient {
  
  export function start(): void {
  
    Navigator.addSettings(new EntitySettings(BillableUserGroupEntity, b => import('./Templates/BillableUserGroup')));
  
    Navigator.addSettings(new EntitySettings(BillingRuleEntity, b => import('./Templates/BillingRule'), {
      onView: async (br) => {
        var script = isEntityPack(br) ? br.entity.billingScript :
          isEntity(br) ? br.billingScript :
            (await Finder.inDB(br, BillingRuleEntity.token(br => br.billingScript)));
  
        var lite = isEntityPack(br) ? toLite(br.entity) :
          isEntity(br) ? toLite(br) :
            br;
  
        await Navigator.view(script!, { extraProps: { billableRule: lite } });
  
        return undefined;
      }
    }));
    Navigator.addSettings(new EntitySettings(BillingScriptEntity, b => import('./Templates/BillingScript'), { modalSize: 'xl' }));
  
    Navigator.getSettings(OrderPositionEntity)?.overrideView(rep => {
      
      if (!rep.ctx.value.isNew)
        rep.insertAfterLine(op => op.type, ctx => [<SearchValueLine ctx={ctx}
          findOptions={{
            queryName: BillingRuleEntity,
            filterOptions: [
              { token: BillingRuleEntity.token(a => a.thenOrderPosition), value: ctx.value }
            ],
            columnOptionsMode: "ReplaceAll",
            columnOptions: [
              { token: BillingRuleEntity.token(a => a.order) },
              { token: BillingRuleEntity.token(a => a.entity.ifLabels).separatedByNewLine() },
              { token: BillingRuleEntity.token(a => a.ifTask) },
              { token: BillingRuleEntity.token(a => a.ifUserGroup) },
              { token: BillingRuleEntity.token(a => a.billingScript!.entity?.project) },
            ]
          }}
          create
          onCreate={async () => {

            var projects = await Finder.useInDBList(ctx.value.order, OrderProjectEntity.token(o => o.entity.projects).element());
            if (!projects)
              return;
            var proj = await SelectorModal.chooseLite(ProjectEntity, projects);
            var billingScript = await Finder.fetchEntities({
              queryName: BillingScriptEntity,
              filterOptions: [{ token: BillingScriptEntity.token(a => a.project), value: proj }],
            });
            if (billingScript.length == 0)
              return Promise.resolve(null);
            billingScript[0].billingRules.insertAt(0, newMListElement(BillingRuleEntity.New({
              billingScript: toLite(billingScript[0]),
              thenBehaviour: 'Workable',
              thenOrderPosition: toLite(ctx.value)
            })));
            return Navigator.view(billingScript[0]);
          }}
        />]); 
  
    });
  
    Finder.addSettings({
      queryName: BillingRuleEntity,
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue" },
          filters: [
            { token: "Entity.Id", operation: "EqualTo" },
            { token: BillingRuleEntity.token(a => a.entity.ifTask).getToString(), operation: "Contains" },
            { token: BillingRuleEntity.token(a => a.entity.ifLabels).any().getToString(), operation: "Contains" },
            { token: BillingRuleEntity.token(a => a.entity.ifUserGroup).getToString(), operation: "Contains" },
            { token: BillingRuleEntity.token(a => a.entity.thenOrderPosition).getToString(), operation: "Contains" },
          ]
        },
      ],
      defaultOrders: [
        { token: BillingRuleEntity.token(a => a.billingScript), orderType: "Ascending" },
        { token: BillingRuleEntity.token(a => a.order), orderType: "Ascending" },
      ]
    });
  
    Navigator.getSettings(LabelEntity)!.overrideView((rep) => {
      rep.insertAfterLine(u => u.color, ctx => [<LabelBillingExtension rep={rep} />]);
    });
  
  }
  
  function LabelBillingExtension(p: { rep: ViewReplacer<LabelEntity> }) {
    var ctx = p.rep.ctx;
  
    var hasBillingAccess = BillingScriptEntity.tryTypeInfo() != null;
    var billingScript = useAPI(() => !hasBillingAccess ? Promise.resolve(null) : Finder.fetchEntities({
      queryName: BillingScriptEntity,
      filterOptions: [{ token: BillingScriptEntity.token(a => a.project), value: ctx.value.project }],
    }), [ctx.value.project])?.firstOrNull(); // for standard user with billing: could have access to type but not in this project
  
    if (ctx.value.isNew || !hasBillingAccess)
      return null;
  
    return (
      <div className="col-sm-6">
        <SearchValueLine ctx={ctx} findOptions={{
          queryName: BillingScriptEntity,
          filterOptions: [
            { token: BillingScriptEntity.token(a => a.entity.billingRules).any().append(br => br.ifLabels).any(), value: ctx.value }
          ]
        }} create onCreate={() => {
          if (billingScript) {
            billingScript?.billingRules.push(newMListElement(BillingRuleEntity.New({
              billingScript: toLite(billingScript),
              ifLabels: [newMListElement(toLite(ctx.value))]
            })));
            return Navigator.view(billingScript);
          }
          return Promise.resolve(null);
        }
        } />
      </div>
    );
  }
}
