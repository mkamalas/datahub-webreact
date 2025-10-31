import React, { useEffect, useState } from 'react';
import { Button, Checkbox, Modal, Typography } from 'antd';
import styled from 'styled-components';
import { DatasetRec } from '../shared';
import { SearchSelectActions } from './SearchSelectActions';

const CheckboxContainer = styled.div`
    display: flex;
    justify-content: left;
    align-items: center;
    padding-left: 20px;
    height: 45px;
`;

const ActionsContainer = styled.div`
    display: flex;
    align-items: center;
`;

const CancelButton = styled(Button)`
    && {
        margin-left: 8px;
        color: #ffffff;
        background: #0066F5;
        border-radius: 4px;
        font-family: 'Arial';
        font-size: 14px;
    }
`;

const StyledCheckbox = styled(Checkbox)`
    margin-right: 12px;
    padding-bottom: 0px;
`;

type Props = {
    isSelectAll: boolean;
    selectedEntities?: DatasetRec[];
    setSelectedEntities?: (entities: DatasetRec[]) => any;
    showCancel?: boolean;
    showActions?: boolean;
    onChangeSelectAll: (selected: boolean) => void;
    onCancel?: () => void;
    refetch?: () => void;
    singleSelect?: boolean;
    bulkDeleteFlag?: boolean;
    diffMap?: Map<string, string>;
    pillCountMap?: Map<string, number>;
};

/**
 * A header for use when an entity search select experience is active.
 *
 * This component provides a select all checkbox and a set of actions that can be taken on the selected entities.
 */
export const SearchSelectBar = ({
    isSelectAll,
    selectedEntities = [],
    setSelectedEntities,
    showCancel = true,
    showActions = true,
    onChangeSelectAll,
    onCancel,
    refetch,
    singleSelect,
    bulkDeleteFlag = false,
    diffMap,
    pillCountMap,
}: Props) => {
    const [selectedEntityCount, setSelectedEntityCount] = useState(0);
    useEffect(() => {
        setSelectedEntityCount(selectedEntities.length);
    }, [selectedEntities]);

    const onClickCancel = () => {
        if (selectedEntityCount > 0) {
            Modal.confirm({
                title: `Exit Selection`,
                content: `Are you sure you want to exit? The changes made to the selection will not be applied.`,
                onOk() {
                    onCancel?.();
                },
                onCancel() {},
                okText: 'Yes',
                maskClosable: true,
                closable: true,
            });
        } else {
            onCancel?.();
        }
    };

    return (
        <>
            {!singleSelect && (
                <CheckboxContainer>
                    <StyledCheckbox
                        checked={isSelectAll}
                        onChange={(e) => onChangeSelectAll(e.target.checked as boolean)}
                    />
                    <Typography.Text strong type="secondary">
                        {selectedEntityCount} selected
                    </Typography.Text>
                </CheckboxContainer>
            )}
            <ActionsContainer>
                {showActions && (
                    <SearchSelectActions
                        selectedEntities={selectedEntities}
                        setSelectedEntities={setSelectedEntities}
                        refetch={refetch}
                        bulkDeleteFlag={bulkDeleteFlag}
                        diffMap={diffMap}
                        pillCountMap={pillCountMap}
                    />
                )}
                {showCancel && <CancelButton onClick={onClickCancel}>Done</CancelButton>}
            </ActionsContainer>
        </>
    );
};
