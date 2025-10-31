import React, { useRef, useState } from 'react';
import { message, Button, Modal, Select, Typography, Tag as CustomTag } from 'antd';
import styled from 'styled-components';

import { useGetAutoCompleteResultsLazyQuery } from '../../../../graphql/search.generated';
import { EntityType, Tag, Entity, ResourceRefInput, AndFilterInput } from '../../../../types.generated';
import CreateTagModal from './CreateTagModal';
import {
    useBatchAddTagsMutation,
    useBatchAddTermsMutation,
    useBatchRemoveTagsMutation,
    useBatchRemoveTermsMutation,
} from '../../../../graphql/mutations.generated';

import { TagTermLabel } from './TagTermLabel';
import { ENTER_KEY_CODE } from '../../../shared/constants';
import { useEnterKeyListener } from '../../../shared/useEnterKeyListener';
import ClickOutside from '../../../shared/ClickOutside';
import GlossaryBrowser from '../../../glossary/GlossaryBrowser/GlossaryBrowser';
import { FORBIDDEN_URN_CHARS_REGEX } from '../../../entity/shared/utils';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { useGetRecommendations } from '../../../shared/recommendation';
import { NewStyledButton } from '../../../shared/styleUtils';

export enum OperationType {
    ADD,
    REMOVE,
}

type EditTagsModalProps = {
    visible: boolean;
    onCloseModal: () => void;
    resources: ResourceRefInput[];
    type?: EntityType;
    operationType?: OperationType;
    defaultValues?: { urn: string; entity?: Entity | null }[];
    onOkOverride?: (result: string[]) => void;
    nodeUrnToHide?: string;
    additionalNodeUrnsToHide?: string[];
    additionalTermUrnsToHide?: string[];
    overrideChildNodesToShow?: Map<string, string[]>;
    overrideChildTermsToShow?: Map<string, string[]>;
    additionalFilters?: AndFilterInput[];
    onRemoveOverride?: (urn: string) => void;
    onSubmit?: (any) => void;
    origin?: string;
};

const TagSelect = styled(Select)`
    width: 480px;
`;

const StyleTag = styled(CustomTag)`
    margin: 2px;
    display: flex;
    justify-content: start;
    align-items: center;
    white-space: nowrap;
    opacity: 1;
    color: #434343;
    line-height: 16px;
`;

export const BrowserWrapper = styled.div<{ isHidden: boolean }>`
    background-color: white;
    border-radius: 5px;
    box-shadow: 0 3px 6px -4px rgb(0 0 0 / 12%), 0 6px 16px 0 rgb(0 0 0 / 8%), 0 9px 28px 8px rgb(0 0 0 / 5%);
    max-height: 380px;
    overflow: auto;
    position: absolute;
    transition: opacity 0.2s;
    width: 480px;
    z-index: 1051;
    ${(props) =>
        props.isHidden &&
        `
        opacity: 0;
        height: 0;
    `}
`;

const CREATE_TAG_VALUE = '____reserved____.createTagValue';

const isValidTagName = (tagName: string) => {
    return tagName && tagName.length > 0 && !FORBIDDEN_URN_CHARS_REGEX.test(tagName);
};

const defaultValuesToSelectedValue = (defaultValues?: { urn: string; entity?: Entity | null }[]): any[] => {
    return (
        defaultValues?.map((defaultValue) => ({
            urn: defaultValue.urn,
            component: <TagTermLabel entity={defaultValue.entity} />,
        })) || []
    );
};

export default function EditTagTermsModal({
    visible,
    onCloseModal,
    resources,
    type = EntityType.Tag,
    operationType = OperationType.ADD,
    defaultValues = [],
    onOkOverride,
    nodeUrnToHide,
    additionalNodeUrnsToHide,
    additionalTermUrnsToHide,
    overrideChildNodesToShow,
    overrideChildTermsToShow,
    additionalFilters,
    onSubmit,
    onRemoveOverride,
    origin,
}: EditTagsModalProps) {
    const entityRegistry = useEntityRegistry();
    const [inputValue, setInputValue] = useState('');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [disableAction, setDisableAction] = useState(false);
    const [urns, setUrns] = useState<string[]>(defaultValues.map((defaultValue) => defaultValue.urn));
    const [selectedTerms, setSelectedTerms] = useState<any[]>(
        type === EntityType.GlossaryTerm ? defaultValuesToSelectedValue(defaultValues) : [],
    );

    const [selectedTags, setSelectedTags] = useState<any[]>(
        type === EntityType.Tag ? defaultValuesToSelectedValue(defaultValues) : [],
    );

    const [isFocusedOnInput, setIsFocusedOnInput] = useState(false);

    const [batchAddTagsMutation] = useBatchAddTagsMutation();
    const [batchRemoveTagsMutation] = useBatchRemoveTagsMutation();
    const [batchAddTermsMutation] = useBatchAddTermsMutation();
    const [batchRemoveTermsMutation] = useBatchRemoveTermsMutation();

    const [tagTermSearch, { data: tagsSearchData, loading: searchLoading }] = useGetAutoCompleteResultsLazyQuery();
    const tagSearchResults: Array<Entity> = tagsSearchData?.autoComplete?.entities || [];
    const { recommendedData, loading: recommendationsLoading } = useGetRecommendations([EntityType.Tag]);
    const loading = (recommendationsLoading as boolean) || searchLoading;
    const inputEl = useRef(null);

    const handleSearch = (text: string) => {
        if (text.length > 0) {
            tagTermSearch({
                variables: {
                    input: {
                        type,
                        query: text,
                        limit: 10,
                        orFilters: additionalFilters,
                    },
                },
            });
        }
    };

    const renderSearchResult = (entity: Entity) => {
        const displayName =
            entity.type === EntityType.Tag ? (entity as Tag).name : entityRegistry.getDisplayName(entity.type, entity);
        const tagOrTermComponent = <TagTermLabel entity={entity} />;
        return (
            <Select.Option data-testid="tag-term-option" value={entity.urn} key={displayName} name={displayName}>
                {tagOrTermComponent}
            </Select.Option>
        );
    };

    const tagResult =
        (!inputValue || inputValue.length === 0) && type === EntityType.Tag ? recommendedData : tagSearchResults;

    const tagSearchOptions = tagResult?.map((result) => {
        return renderSearchResult(result);
    });

    const inputExistsInTagSearch = tagSearchResults.some((entity: Entity) => {
        const displayName = entityRegistry.getDisplayName(entity.type, entity);
        return displayName.toLowerCase() === inputValue.toLowerCase();
    });

    if (
        operationType === OperationType.ADD &&
        !inputExistsInTagSearch &&
        isValidTagName(inputValue) &&
        type === EntityType.Tag &&
        urns.length === 0
    ) {
        tagSearchOptions?.push(
            <Select.Option value={CREATE_TAG_VALUE} key={CREATE_TAG_VALUE}>
                <Typography.Link> Create {inputValue}</Typography.Link>
            </Select.Option>,
        );
    }

    const tagRender = (props) => {
        // eslint-disable-next-line react/prop-types
        const { closable, onClose, value } = props;
        const onPreventMouseDown = (event) => {
            event.preventDefault();
            event.stopPropagation();
        };
        const selectedItem =
            type === EntityType.GlossaryTerm
                ? selectedTerms.find((term) => term.urn === value).component
                : selectedTags.find((term) => term.urn === value).component;

        return (
            <StyleTag onMouseDown={onPreventMouseDown} closable={closable} onClose={onClose}>
                {selectedItem}
            </StyleTag>
        );
    };

    // Handle the Enter press
    useEnterKeyListener({
        querySelectorToExecuteClick: '#addTagButton',
    });

    function handleOnClickBack() {
        setInputValue('');
        setShowCreateModal(false);
    }

    if (showCreateModal) {
        return (
            <CreateTagModal
                visible={visible}
                onClose={onCloseModal}
                onBack={handleOnClickBack}
                tagName={inputValue}
                resources={resources}
                addParentCallback={onOkOverride}
            />
        );
    }

    // When a Tag or term search result is selected, add the urn to the Urns
    const onSelectValue = (urn: string) => {
        if (urn === CREATE_TAG_VALUE) {
            if (isValidTagName(inputValue)) {
                setShowCreateModal(true);
            }
            return;
        }
        const newUrns = [...(urns || []), urn];
        const selectedSearchOption = tagSearchOptions?.find((option) => option.props.value === urn);
        const selectedTagOption = tagResult?.find((tag) => tag.urn === urn);
        setUrns(newUrns);
        setSelectedTerms([
            ...selectedTerms,
            {
                urn,
                component: <TagTermLabel termName={selectedSearchOption?.props.name} />,
                displayName: selectedSearchOption?.props.name,
            },
        ]);
        setSelectedTags([
            ...selectedTags,
            {
                urn,
                component: <TagTermLabel entity={selectedTagOption} />,
            },
        ]);
        if (inputEl && inputEl.current) {
            (inputEl.current as any).blur();
        }
    };

    // When a Tag or term search result is deselected, remove the urn from the Owners
    const onDeselectValue = (urn: string) => {
        const newUrns = urns?.filter((u) => u !== urn);
        setUrns(newUrns);
        setInputValue('');
        setIsFocusedOnInput(true);
        setSelectedTerms(selectedTerms.filter((term) => term.urn !== urn));
        setSelectedTags(selectedTags.filter((term) => term.urn !== urn));
        onRemoveOverride && onRemoveOverride(urn)
    };

    const batchAddTags = () => {
        batchAddTagsMutation({
            variables: {
                input: {
                    tagUrns: urns,
                    resources,
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Added ${type === EntityType.GlossaryTerm ? 'Terms' : 'Tags'}!`,
                        duration: 2,
                    });
                }
            })
            .catch((e) => {
                message.destroy();
                if (
                    resources.length > 1 &&
                    e.message === 'Unauthorized to perform this action. Please contact your DataHub administrator.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets that you do not own. The bulk edit being performed will not be saved.',
                        duration: 3,
                    });
                } else {
                    message.error({ content: `Failed to add: \n ${e.message || ''}`, duration: 3 });
                }
            })
            .finally(() => {
                setDisableAction(false);
                onCloseModal();
                setUrns([]);
            });
    };

    const batchAddTerms = () => {
        batchAddTermsMutation({
            variables: {
                input: {
                    termUrns: urns,
                    resources,
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Added ${type === EntityType.GlossaryTerm ? 'Terms' : 'Tags'}!`,
                        duration: 2,
                    });
                }
            })
            .catch((e) => {
                message.destroy();
                if (
                    resources.length > 1 &&
                    e.message === 'Unauthorized to perform this action. Please contact your DataHub administrator.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets that you do not own. The bulk edit being performed will not be saved.',
                        duration: 3,
                    });
                } else {
                    message.error({ content: `Failed to add: \n ${e.message || ''}`, duration: 3 });
                }
            })
            .finally(() => {
                setDisableAction(false);
                onCloseModal();
                setUrns([]);
            });
    };

    const batchRemoveTags = () => {
        batchRemoveTagsMutation({
            variables: {
                input: {
                    tagUrns: urns,
                    resources,
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Removed ${type === EntityType.GlossaryTerm ? 'Terms' : 'Tags'}!`,
                        duration: 2,
                    });
                }
            })
            .catch((e) => {
                message.destroy();
                if (
                    resources.length > 1 &&
                    e.message === 'Unauthorized to perform this action. Please contact your DataHub administrator.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets that you do not own. The bulk edit being performed will not be saved.',
                        duration: 3,
                    });
                } else if (
                    e.message ===
                    'The field you are attempting to change on this dataset is locked and can only be edited by the source. Changes will not be saved.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets with locked fields which can only be edited by the source. The bulk edit being performed will not be saved. ',
                        duration: 3,
                    });
                } else {
                    message.error({ content: `Failed to remove: \n ${e.message || ''}`, duration: 3 });
                }
            })
            .finally(() => {
                setDisableAction(false);
                onCloseModal();
                setUrns([]);
            });
    };

    const batchRemoveTerms = () => {
        batchRemoveTermsMutation({
            variables: {
                input: {
                    termUrns: urns,
                    resources,
                },
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    message.success({
                        content: `Removed ${type === EntityType.GlossaryTerm ? 'Terms' : 'Tags'}!`,
                        duration: 2,
                    });
                }
            })
            .catch((e) => {
                message.destroy();
                if (
                    resources.length > 1 &&
                    e.message === 'Unauthorized to perform this action. Please contact your DataHub administrator.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets that you do not own. The bulk edit being performed will not be saved.',
                        duration: 3,
                    });
                } else if (
                    e.message ===
                    'The field you are attempting to change on this dataset is locked and can only be edited by the source. Changes will not be saved.'
                ) {
                    message.error({
                        content:
                            'Your bulk edit selection included datasets with locked fields which can only be edited by the source. The bulk edit being performed will not be saved. ',
                        duration: 3,
                    });
                } else {
                    message.error({ content: `Failed to remove: \n ${e.message || ''}`, duration: 3 });
                }
            })
            .finally(() => {
                setDisableAction(false);
                onCloseModal();
                setUrns([]);
            });
    };

    const editTags = () => {
        if (operationType === OperationType.ADD) {
            batchAddTags();
        } else {
            batchRemoveTags();
        }
    };

    const editTerms = () => {
        if (operationType === OperationType.ADD) {
            batchAddTerms();
        } else {
            batchRemoveTerms();
        }
    };

    // Function to handle the modal action's
    const onOk = () => {
        if (onOkOverride) {
            onOkOverride(selectedTerms);
            onCloseModal();
            return;
        }

        if (!resources) {
            onCloseModal();
            return;
        }
        setDisableAction(true);

        if (type === EntityType.Tag) {
            editTags();
        } else {
            editTerms();
        }
    };

    function selectTermFromBrowser(urn: string, displayName: string) {
        setIsFocusedOnInput(false);
        const newUrns = [...(urns || []), urn];
        setUrns(newUrns);
        setSelectedTerms([...selectedTerms, { urn, component: <TagTermLabel termName={displayName} />, displayName }]);
    }

    function clearInput() {
        setInputValue('');
        setTimeout(() => setIsFocusedOnInput(true), 0); // call after click outside
    }

    function handleBlur() {
        setInputValue('');
    }

    function handleKeyDown(event) {
        if (event.keyCode === ENTER_KEY_CODE) {
            (inputEl.current as any).blur();
        }
    }

    const isOriginFromApprovals = origin && origin.includes('approvals') || false;

    const title = isOriginFromApprovals ? 'Editing Product' :`${operationType === OperationType.ADD ? 'Add' : 'Remove'} ${entityRegistry.getEntityName(type)}s`;

    const isShowingGlossaryBrowser = !inputValue && type === EntityType.GlossaryTerm && isFocusedOnInput;
    return (
        <Modal
            width={isOriginFromApprovals ? 700 : 520 }
            title={title}
            visible={visible}
            onCancel={onCloseModal}
            footer={(
                isOriginFromApprovals ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                    <NewStyledButton 
                        isPrimary={false} 
                        baseColor="#0066F5" 
                        type="text" 
                        onClick={onCloseModal}
                    >
                        Cancel
                    </NewStyledButton>
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066F5"
                        id="addTagButton"
                        data-testid="add-tag-term-from-modal-btn"
                        onClick={onOk}
                        disabled={urns.length === 0 || disableAction}
                    >
                        Done
                    </NewStyledButton>
                </div>
                ) : (
                <>
                    <Button onClick={onCloseModal} type="text">
                        Cancel
                    </Button>
                    <Button
                        id="addTagButton"
                        data-testid="add-tag-term-from-modal-btn"
                        onClick={onOk}
                        disabled={urns.length === 0 || disableAction}
                    >
                        Done
                    </Button>
                </>
                )
            )}
        >
            <ClickOutside onClickOutside={() => setIsFocusedOnInput(false)}>
                <TagSelect
                    data-testid="tag-term-modal-input"
                    style={isOriginFromApprovals ?  {width: 660} : {width: 480}}
                    autoFocus
                    defaultOpen
                    mode="multiple"
                    ref={inputEl}
                    filterOption={false}
                    placeholder={`Search for ${entityRegistry.getEntityName(type)?.toLowerCase()}...`}
                    showSearch
                    defaultActiveFirstOption={false}
                    onSelect={(asset: any) => onSelectValue(asset)}
                    onDeselect={(asset: any) => onDeselectValue(asset)}
                    onSearch={(value: string) => {
                        // eslint-disable-next-line react/prop-types
                        handleSearch(value.trim());
                        // eslint-disable-next-line react/prop-types
                        setInputValue(value.trim());
                    }}
                    tagRender={tagRender}
                    value={urns}
                    onClear={clearInput}
                    onFocus={() => setIsFocusedOnInput(true)}
                    onBlur={handleBlur}
                    onInputKeyDown={handleKeyDown}
                    dropdownStyle={isShowingGlossaryBrowser ? { display: 'none' } : {}}
                >
                    {tagSearchOptions}
                </TagSelect>
                <BrowserWrapper isHidden={!isShowingGlossaryBrowser} style={ isOriginFromApprovals ? {width: 660} : {width: 480} }>
                    <GlossaryBrowser
                        isSelecting
                        selectTerm={selectTermFromBrowser}
                        nodeUrnToHide={nodeUrnToHide}
                        additionalNodeUrnsToHide={additionalNodeUrnsToHide}
                        additionalTermUrnsToHide={additionalTermUrnsToHide}
                        overrideChildNodesToShow={overrideChildNodesToShow}
                        overrideChildTermsToShow={overrideChildTermsToShow}
                    />
                </BrowserWrapper>
            </ClickOutside>
        </Modal>
    );
}
