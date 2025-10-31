import { BookOutlined } from '@ant-design/icons';
import { message, Modal, Tag } from 'antd';
import Highlight from 'react-highlighter';
import styled from 'styled-components';

import { useEntityRegistry } from '@app/useEntityRegistry';

import { useRemoveTermMutation } from '@graphql/mutations.generated';
import AISparkleBlueIcon from '../../images/AISparkleBlueIcon.svg'; 
import { GetGlossaryNameForDataProtection } from '@app/dataforge/shared';
import { ProposalStatus, SubResourceType } from '@types';
import { useUpdateProposalsInfoMutation } from '@graphql/mlEnrichments.generated';

const highlightMatchStyle = { background: '#ffe58f', padding: '0' };

const StyledTag = styled(Tag) <{ fontSize?: number; highlightTerm?: boolean }>`
    &&& {
        ${(props) =>
        props.highlightTerm &&
        `
                background: ${props.theme.styles['highlight-color']};
                border: 1px solid ${props.theme.styles['highlight-border-color']};
            `}
    }
    ${(props) => props.fontSize && `font-size: ${props.fontSize}px;`}
`;

interface Props {
    term: any;
    entityUrn?: string;
    entitySubresource?: string;
    canRemove?: boolean;
    readOnly?: boolean;
    highlightText?: string;
    fontSize?: number;
    onOpenModal?: () => void;
    refetch?: () => Promise<any>;
    showAISparkleIcon?: boolean; 
    isAISuggestedGlossaryTerm?: boolean; 
    metadataProposalId?: string;

}

export default function AITermContent({
    term,
    entityUrn,
    entitySubresource,
    canRemove,
    readOnly,
    highlightText,
    fontSize,
    onOpenModal,
    refetch,
    showAISparkleIcon,
    isAISuggestedGlossaryTerm,
    metadataProposalId,
}: Props) {
    const entityRegistry = useEntityRegistry();
    const [removeTermMutation] = useRemoveTermMutation();
    const [updateProposals] = useUpdateProposalsInfoMutation();
    const proposalUrn = 'urn:li:metadataProposal:' + metadataProposalId;
    const updateGlossaryTerms = async (urn: string, status: ProposalStatus) => {
            try {
                await updateProposals({
                    variables: {
                        urn: urn,
                        input: {
                            proposalStatus: status,
                        },
                    },
                });
            } catch (error) {
                console.error('Failed to update proposal status:', error);
            }
        };

    const removeTerm = (termToRemove: string) => {
        onOpenModal?.();
        const termName = termToRemove && GetGlossaryNameForDataProtection(term);
        Modal.confirm({
            title: `Do you want to remove ${termName} term?`,
            content: `Are you sure you want to remove the ${termName} term?`,
            onOk() {
                if (entityUrn) {
                    removeTermMutation({
                        variables: {
                            input: {
                                termUrn: term,
                                resourceUrn: entityUrn || '',
                            },
                        },
                    })
                        .then(({ errors }) => {
                            if (!errors) {
                                message.success({ content: 'Removed Term!', duration: 2 });
                            }
                        })
                        .then(refetch)
                        .catch((e) => {
                            message.destroy();
                            message.error({ content: `Failed to remove term: \n ${e.message || ''}`, duration: 3 });
                        });
                }
            },
            onCancel() { },
            okText: 'Yes',
            maskClosable: true,
            closable: true,
        });
    };


    return (

        <StyledTag
            key={term} 
            style={{
                cursor: 'pointer',
                fontFamily: "Enterprise Sans VF",
                display: 'flex', 
                alignItems: 'center', 
            }}
            closable={canRemove && !readOnly}
            onClose={(e) => {
                e.preventDefault();
                updateGlossaryTerms(proposalUrn, ProposalStatus.Rejected);
                removeTerm(term);
            }}
        >
            <div
                style={{
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                }}
            >
                {isAISuggestedGlossaryTerm && showAISparkleIcon && (
                    <img
                        src={AISparkleBlueIcon}
                        alt="AI Sparkle Blue Icon"
                        style={{ width: '16px', height: '18px' }}
                    />
                )}
                <BookOutlined />
                <Highlight style={{ marginLeft: 0 }} matchStyle={highlightMatchStyle} search={highlightText}>
                    <span style={{ display: 'inline-block' }}>
                        {GetGlossaryNameForDataProtection(term)}
                    </span>
                </Highlight>
            </div>
        </StyledTag>
    );
}