import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { isEntityPack, isLite, Lite, SearchMessage, toLite, getToString } from '@framework/Signum.Entities';
import {
  DomainState, MemberEntity, ProjectMessage, ProjectPermission,  
} from '../Meros.Project';
import { FindOptionsAutocompleteConfig, FontAwesomeIcon } from '@framework/Lines';
import { isPermissionAuthorized } from '@framework/AppContext';
import { reloadTypesInDomains,
  typeAllowedInDomain } from '@framework/Reflection'
import { Constructor } from '@framework/Constructor'
  import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { PortfolioEntity, PortfolioOperation, PortfolioQuery, ProjectParentOperation } from './Meros.Project.Portfolio'
import { ajaxGet } from '../../../Framework/Signum/React/Services'
import { DashboardEntity } from '../../../Framework/Extensions/Signum.Dashboard/Signum.Dashboard'
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent'

export namespace PortfolioClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/defaultDashboard/:domainKey", element: <ImportComponent onImport={() => import("./Templates/DefaultDashboard")} /> });

    Navigator.addSettings(new EntitySettings(PortfolioEntity, a => import('./Templates/Portfolio'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreatePortfolio) ? 'IsSearch' : 'Never',
      isViewableLite: lite => typeAllowedInDomain(PortfolioEntity, lite),
      modalSize: "xl",
      avoidPopup: true,
      onNavigateRoute: (typeName, id) => `/defaultDashboard/${typeName};${id}`,
      renderLite: (lite, hl) => {
        return <span><FontAwesomeIcon icon="trees" className="me-1" title={PortfolioEntity.niceName()} />{hl.highlight(getToString(lite))}</span>;
      },
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: PortfolioEntity,
          includeDefaultFilters: true,
          orderOptions: [
            { token: "Entity.ToString", orderType: "Ascending" }
          ],
          filterOptions: [str ? null : {
            token: PortfolioEntity.token(a => a.entity).expression<Lite<MemberEntity>>("MyMember"),
            operation: "DistinctTo",
            value: null
          }]
        }), {
          minLength: 0,
          showType: showType,
          notFoundMessage: fo?.filterOptions ? undefined : ProjectMessage.No0AssignedToYou.niceToString(PortfolioEntity.nicePluralName())
        })
      }
    }));

    Operations.addSettings(new EntityOperationSettings(PortfolioOperation.Save, {
      onClick: async eoc => {
        await eoc.defaultClick();
        reloadTypesInDomains();
      }
    }));

    Operations.addSettings(new EntityOperationSettings(PortfolioOperation.Delete, {
      isVisible: e => false,
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectParentOperation.DetachFromParent, {
      isVisible: e => false,
    }));

    Finder.addSettings({
      queryName: PortfolioEntity,
      inPlaceNavigation: true,
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.Id", operation: "EqualTo" },
            { token: "Entity.ToString", operation: "Contains" },
            { token: PortfolioEntity.token(a => a.entity.name), operation: "Contains" },
          ]
        },
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 1 },
          token: PortfolioEntity.token(a => a.entity.state),
          value: DomainState.value("Active"),
        }
      ],
      defaultOrders: [
        {
          token: PortfolioEntity.token(a => a.name), orderType: "Ascending"
        }
      ]
    });

    Finder.addSettings({
      queryName: PortfolioQuery.Domains,
      defaultFilters: [
        { token: "Name", operation: "Contains", pinned: { active: "WhenHasValue", splitValue: true, column: 0 } },
      ],
      allowCreate: false,
    });

    Finder.addSettings({
      queryName: PortfolioQuery.DomainChildren,
      defaultFilters: [
        { token: "Name", operation: "Contains", pinned: { active: "WhenHasValue", splitValue: true, column: 0 } },
      ],
      allowCreate: false,
    });
  }
  export namespace API {
    export function getDomainDashboard(litekey: string): Promise<Lite<DashboardEntity>> {
      return ajaxGet({ url: `/api/getDomainDashboard/${litekey}` });
    }
  }
}
