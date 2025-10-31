import { Button, Modal } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import { EntityType } from '../../../types.generated';
import ClickOutside from '../../shared/ClickOutside';
import { DatasetRec } from '../shared';
import { DataProductRec } from '../dataAssetRegistration/DataAssetMainInformation';
import { SearchSelect } from './SearchSelect';
import '../productRegistration/ProductRegistrationPage.less';
import { NewStyledButton } from '../../shared/styleUtils';

const StyledModal = styled(Modal)`
    top: 30px;
`;

const MODAL_WIDTH_PX = 1500;

const MODAL_BODY_STYLE = { padding: 0 };

type Props = {
    fixedEntityTypes?: Array<EntityType> | null;
    placeholderText?: string | null;
    titleText?: string | null;
    continueText?: string | null;
    onContinue: (entityUrns: string[]) => void;
    onCancel?: () => void;
    initialSelected: DatasetRec[];
    singleSelect?: boolean;
    isMLEnrichmentsFlow?: boolean;
    hideType?: boolean;
    isAssetType?: boolean;
    isProductType?: boolean;
    isRoleType?: boolean;
    extraCustomFilters?: any[];
};

/**
 * Modal that can be used for searching & selecting a subset of the entities in the Metadata Graph in order to take a specific action.
 *
 * This component provides easy ways to filter for a specific set of entity types, and provides a set of entity urns
 * when the selection is complete.
 */
export const SearchSelectModal = ({
    fixedEntityTypes,
    placeholderText,
    titleText,
    continueText,
    onContinue,
    onCancel,
    initialSelected,
    singleSelect,
    isMLEnrichmentsFlow,
    hideType,
    isAssetType,
    isProductType,
    isRoleType,
    extraCustomFilters
}: Props) => {
    const [selectedEntities, setSelectedEntities] = useState<DatasetRec[]>(initialSelected);

    const onCancelSelect = () => {
        if (selectedEntities.length > 0) {
            Modal.confirm({
                title: `Exit Selection`,
                content: `Are you sure you want to exit?  The changes made to the selection will not be applied.`,
                onOk() {
                    onCancel?.();
                },
                onCancel() { },
                okText: 'Yes',
                maskClosable: true,
                closable: true,
            });
        } else {
            onCancel?.();
        }
    };

    return (
        <ClickOutside onClickOutside={onCancelSelect} wrapperClassName="search-select-modal">
            <StyledModal
                wrapClassName="search-select-modal dataset-select-modal DataForge"
                bodyStyle={MODAL_BODY_STYLE}
                title={<div className="select-modal-header">{titleText || 'Select entities'}</div>}
                width={MODAL_WIDTH_PX}
                visible
                onCancel={onCancelSelect}
                footer={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={onCancel}
                            className="modalCancelBtn"
                            size="large"
                            id="search-select-modal-cancel"
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            className="modalSelectBtn"
                            size="large"
                            id="search-select-modal-done"
                            onClick={() => onContinue(selectedEntities.map((entity) => JSON.stringify(entity)))}
                            disabled={selectedEntities.length === 0}
                        >
                            {continueText || 'Done'}
                        </NewStyledButton>
                    </div>
                }
            >
                <SearchSelect
                    fixedEntityTypes={fixedEntityTypes}
                    placeholderText={placeholderText}
                    selectedEntities={selectedEntities}
                    setSelectedEntities={setSelectedEntities}
                    singleSelect={singleSelect}
                    isMLEnrichmentsFlow={isMLEnrichmentsFlow}
                    hideType={hideType}
                    isAssetType={isAssetType}
                    isProductType={isProductType}
                    isRoleType={isRoleType}
                    extraCustomFilters={extraCustomFilters}
                />
            </StyledModal>
        </ClickOutside>
    );
};