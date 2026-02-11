import * as React from 'react'
import ReactDOM from 'react-dom';
import { getToString, Lite } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import ContextMenu, { ContextMenuPosition, getPositionElement } from '@framework/SearchControl/ContextMenu';
import { Dropdown } from 'react-bootstrap';
import { BoardMessage } from '../Meros.Tasks';
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto';
import { LinkButton } from '@framework/Basics/LinkButton';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';


export interface UserSelectorProps {
  onOpen?: () => void;
  user: Lite<UserEntity> | null | undefined;
  onChange: (user: Lite<UserEntity> | undefined) => void;
  users?: Lite<UserEntity>[];
}

export function UserSelector({ user, onChange, users, onOpen }: UserSelectorProps): React.JSX.Element {

  const [contextMenu, setContextMenu] = React.useState<ContextMenuPosition | undefined>(undefined);
  const [filter, setFilter] = React.useState<string>("");

  function handleOnOpen(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    e.stopPropagation();
    onOpen && onOpen();
    if (contextMenu)
      setContextMenu(undefined);
    else {
      setFilter("");
      setContextMenu(getPositionElement(e.currentTarget));
    }
  }

  function handleOnHide() {
    setContextMenu(undefined);
    setFilter("");
  }

  var aRef = React.useRef<HTMLAnchorElement>(null);
  const firstItemRef = React.useRef<HTMLAnchorElement>(null);

  const currentUserEntity = AuthClient.currentUser();
  const showFilter = (users?.length ?? 0) > 8;

  const sortedUsers = React.useMemo(() => {
    if (!users) return undefined;

    const filtered = filter ? users.filter(u => getToString(u).toLowerCase().includes(filter.toLowerCase())) : users;

    return filtered.sort((a, b) => {
      const aIsCurrent = a.id === currentUserEntity.id;
      const bIsCurrent = b.id === currentUserEntity.id;

      if (aIsCurrent && !bIsCurrent) return -1;
      if (!aIsCurrent && bIsCurrent) return 1;

      return getToString(a).localeCompare(getToString(b));
    });
  }, [users, filter, currentUserEntity]);

  function handleFilterKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      firstItemRef.current?.focus();
    }
  }

  return (
    <div className="d-flex">
      <LinkButton title="User" onClick={handleOnOpen} className="user-button" ref={aRef}>
        {user == null ? <FontAwesomeIcon aria-hidden={true} icon="circle-user" /> : <SmallProfilePhoto user={user} />}
      </LinkButton>
      {contextMenu &&
        ReactDOM.createPortal(
        <ContextMenu position={contextMenu!} onHide={handleOnHide} itemsCount={sortedUsers?.length ?? 0} className="meros-board">
          {showFilter && (
            <div className="px-3 py-2">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Filter users..."
                value={filter}
                onChange={e => setFilter(e.target.value)}
                onClick={e => e.stopPropagation()}
                onKeyDown={handleFilterKeyDown}
                autoFocus
              />
            </div>
          )}
          <Dropdown.Item ref={firstItemRef} onClick={e => { e.stopPropagation(); onChange(undefined); handleOnHide(); }}><FontAwesomeIcon aria-hidden={true} icon="circle-user" className="user-circle-none" style={{ fontSize: "22px", verticalAlign: "-5px" }} /> {BoardMessage.NoOne.niceToString()}</Dropdown.Item>
          {sortedUsers && sortedUsers.map(u => <Dropdown.Item key={u.id} onClick={e => { e.stopPropagation(); onChange(u); handleOnHide(); }}>
            <span className="d-flex align-items-center"> <SmallProfilePhoto user={u} /> &nbsp;{getToString(u)}</span></Dropdown.Item>)}
        </ContextMenu>,
          document.body)
      }
    </div>
  );
}
