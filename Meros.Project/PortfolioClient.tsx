import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { isEntityPack, Lite, toLite } from '@framework/Signum.Entities';
import {
  PortfolioEntity,
  ProgramEntity,
  MemberEntity, ProjectMessage, ProjectPermission, PortfolioQuery, 
} from './Meros.Project';
import { FindOptionsAutocompleteConfig } from '@framework/Lines';
import { isPermissionAuthorized } from '@framework/AppContext';
import { queryAllowedInContext } from '@framework/Reflection'

export namespace PortfolioClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(ProgramEntity, a => import('./Templates/Program'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'IsSearch' : 'Never',
      isViewableFunction: e => isEntityPack(e) ? e.entity.isNew || queryAllowedInContext(ProgramEntity, toLite(e.entity)) : queryAllowedInContext(ProgramEntity, e),
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: ProgramEntity,
          includeDefaultFilters: true,
          filterOptions: [str ? null : {
            token: ProgramEntity.token(a => a.entity).expression<Lite<MemberEntity>>("MyMember"),
            operation: "DistinctTo",
            value: null
          }]
        }), {
          minLength: 0,
          showType: showType,
          notFoundMessage: fo?.filterOptions ? undefined : ProjectMessage.No0AssignedToYou.niceToString(ProgramEntity.nicePluralName())
        })
      }
    }));

    Navigator.addSettings(new EntitySettings(PortfolioEntity, a => import('./Templates/Portfolio'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'IsSearch' : 'Never',
      isViewableFunction: e => isEntityPack(e) ? e.entity.isNew || queryAllowedInContext(PortfolioEntity, toLite(e.entity)) : queryAllowedInContext(PortfolioEntity, e),
      modalSize: "xl",
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: PortfolioEntity,
          includeDefaultFilters: true,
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


    Finder.addSettings({
      queryName: PortfolioQuery.Domains,
      defaultFilters: [
        { token: "Name", operation: "Contains", pinned: { active: "WhenHasValue", splitValue: true, column: 0 } },
      ],
      allowCreate: false,
    });
  }
}
